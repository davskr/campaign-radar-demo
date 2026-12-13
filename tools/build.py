"""Rebuild the public fixture with python3 tools/build.py."""
from datetime import date,timedelta
from pathlib import Path
import random,json
root=Path(__file__).resolve().parents[1]
rng=random.Random(1412)
data=json.loads((root/'tools/sample.json').read_text())
# Offer | latest announcement (or existing) | prior update | decision | risk | proof
stories="""Machine sensors||published Italian installation guides|who owns Italian accounts|Two distributors could bid for the same plants.|a territory worksheet for splitting direct and partner accounts
Cold storage temperature sensors||added overnight calibration shifts|how to allocate new capacity|Filling the plant through resellers could delay direct orders.|a capacity plan separating distributor and direct orders
Wireless mill sensors||released a battery life report|which mills qualify for rollout|Pilot results may depend on the age of each mill.|a three-site pilot scorecard for downtime and installation cost
Marketplace payouts||published an integration guide|which exceptions need manual review|New marketplaces can multiply the number of disputed payouts.|a reconciliation checklist for refunds and split payments
Merchant payment processing||opened a merchant support desk|which merchants to target first|Support costs can outweigh fees from small merchants.|a merchant margin model including support costs
Regional cloud storage||listed two new hosting locations|which regions justify investment|Regional demand may be too thin to recover fixed costs.|a regional break-even model for storage capacity
Airflow meters||certified a retrofit partner|which buildings fit the retrofit|Older sites could require expensive installation work.|a retrofit checklist comparing two installation scenarios
Payment reconciliation software||added a partner training course|how partners qualify deals|Partners may refer high-volume accounts with little margin.|a partner scorecard weighted by implementation cost
Cloud workflow software||opened a product advisory council|what the next release should prioritise|Current customers and new buyers may want different features.|a roadmap comparing renewal risks with new sales
Vibration sensors|launched a monitoring kit for small factories|listed its first rental option|when rental beats purchase|Rental could open smaller sites but raise service costs.|a rental cost comparison for three plant sizes
Cloud cost management|introduced annual spend commitments|added usage alerts|where to set spend limits|Seasonal customers may resist an annual minimum.|a usage model testing three contract thresholds
Card processing|added same-day settlement|published cutoff times for retailers|who should get faster payouts|Early settlement may increase working capital needs.|a worksheet comparing settlement timing and cash needs
Cloud backup|opened a partner recovery lab|added restore testing|which recovery targets buyers value|Fast restores could carry a premium only for critical workloads.|a recovery test plan for two workload classes
Water pressure sensors|began a leak detection pilot|installed a municipal test network|how to measure water savings|False alerts can erase savings through unnecessary visits.|a pilot tracker for leaks and false alarms
Invoice payments|added automated reminders|launched a dispute inbox|who handles disputed invoices|Automated reminders could reach buyers with open disputes.|a sample escalation path for disputed invoices
Cloud access software|opened its access review beta|added audit exports|which reviews to automate|Manual exceptions may remain the main source of delays.|a review checklist separating standard and exceptional access
Factory vision sensors|introduced a camera inspection line|published defect detection results|which defects require inspection|Faster inspection might increase false rejects.|a test matrix for inspection speed and accuracy
Retail checkout software|signed a retail integrator|opened a sandbox for retailers|who funds integration work|Custom checkout work can delay repeat deployments.|a cost split for standard and custom rollouts
Cloud planning software|introduced metered pricing|published a usage calculator|which customers should migrate first|Light users could pay less after migration.|a migration model for light and heavy users
Humidity sensors|released a self-calibrating probe|extended its service interval|how to price calibration|A longer service interval could reduce recurring revenue.|a service margin model for two calibration intervals
Industrial gas sensors|added a remote monitoring plan|opened a service centre|how to bundle support|Support calls may concentrate among the smallest sites.|a support cost breakdown by site size
Payment screening|launched a merchant review queue|added transaction filters|which cases deserve escalation|Too many flags can slow down legitimate payouts.|a review model comparing false positives and queue time
Cloud scheduling software|introduced team licences|released shared calendars|which teams need paid seats|Occasional users could make seat pricing hard to defend.|a licence comparison for full and occasional users
Packaging line sensors|began a packaging line trial|added an installation partner|which sites can scale|Custom fitting may consume the margin on smaller sites.|a rollout worksheet comparing fitting time by site
Digital payments|added an invoicing option|tested invoice links|which buyers need invoicing|Manual reconciliation may offset the adoption benefit.|a sample invoice matching workflow
Warehouse sensors|introduced pallet tracking|added handheld scanner support|where to deploy readers|Blind spots could require more hardware than budgeted.|a reader placement plan comparing two warehouse layouts""".splitlines()
extra={0:['opened a Milan repair desk','advertised a channel manager role','added Italian training dates','tested an installer portal'],3:['invited sellers to test bulk refunds','added payout status alerts'],5:['published regional usage figures'],16:['announced a factory open day']}
end=date(2026,12,13)
for i,(a,line) in enumerate(zip(data['accounts'],stories,strict=True)):
    offer,new,old,decision,risk,proof=line.split('|')
    a["de"]= (root/"tools/de.txt").read_text().splitlines()[i].split("|")
    if i==8: a['date:Trigger date:start']='2026-11-16'
    latest=date.fromisoformat(a['date:Trigger date:start']) if a.get('date:Trigger date:start') else end-timedelta(days=rng.randrange(21))
    if i==16: latest=end
    events=[a.get('Trigger',a['Name']+' '+new+'.')]+[a['Name']+' '+v+'.' for v in [old]+extra.get(i,[])]
    days=[0]+sorted(rng.sample(range(1,30-(end-latest).days),len(events)-1))
    a.update(offer=offer,decision=decision,risk=risk,proof=proof,signals=[],**{'Next step':'Confirm '+decision+'.'})
    for j,(day,event) in enumerate(zip(days,events)):
        a['signals'].append(dict(date=(latest-timedelta(days=day)).isoformat(),text=event,source=['Company newsroom','Product bulletin','Company update'][min(j,2)],relevance=('High' if i<6 or i==16 else rng.choice(['High','Medium'])) if not j else rng.choice(['Medium','Low'])))
assert len(stories)==26 and sum(len(a['signals']) for a in data['accounts'])==60
(root/'territory-data.json').write_text(json.dumps(data,ensure_ascii=False,indent=1)+'\n')
