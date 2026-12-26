"""Separate annual passenger movements from monthly security-screened passengers."""
from collections import defaultdict
from checkpoints import checkpoints
from yvr import check_documents
from store_data import histories, publish, table

def change(values, date, baseline, measure):
    current=values.get((date,measure)); base=values.get((baseline,measure))
    return '' if current is None or not base else f'{(current/base-1)*100:+.1f}%'

def collect(source,config,stage):
    records=[]; history={}; covered=[]
    codes=config['airportCodes']
    for series in config['series']:
        airports=defaultdict(dict)
        path = source.get(series['file'], config['inputs'][series['key']])
        if series['key'] == 'monthly':
            checkpoints(path, config, stage)
        with table(path) as rows:
            for r in rows:
                geo=r['GEO']; measure=r[series['field']]
                if ', ' not in geo or geo.startswith('Total of eight') or measure not in series['measures']: continue
                if r['UOM']!='Number' or r['SCALAR_FACTOR']!='units': raise ValueError('Unexpected passenger units')
                value=int(r['VALUE']) if r['VALUE'] else None
                airports[geo][(r['REF_DATE'],measure)] = value
        key_metric=series['measures'][0]
        for geo,values in sorted(airports.items()):
            dates=sorted({d for d,m in values if m==key_metric and values[(d,m)] is not None},reverse=True)
            if not dates: continue
            latest=dates[0]; stamp=latest[4:]; previous=str(int(latest[:4])-1)+stamp
            name,region=geo.rsplit(', ',1); code=codes.get(name,'')
            title=f'{name} ({code})' if code else name
            identifier=series['key']+'-'+geo
            history[identifier]=[[d]+[values.get((d,m)) for m in series['measures']] for d in dates]
            records.append([title,series['name'],region,latest,values[(latest,key_metric)],change(values,latest,previous,key_metric),change(values,latest,'2019'+stamp,key_metric),identifier,series['url']])
            covered.append(latest)
    histories(stage,history)
    check_documents(source,stage)
    return records, 'Annual records from 2008 and monthly screening from 2019. Latest observation '+max(covered)

if __name__=='__main__':publish(collect)
