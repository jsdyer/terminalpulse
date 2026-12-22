// Exports stay local. Quote spreadsheet cells, preserving genuine signed numbers.
export function csvText(rows) {
  const field = value => {
    const raw = String(value ?? '');
    const text = /^[\s]*[=+@-]/.test(raw) && !/^-?\d+(\.\d+)?$/.test(raw) ? "'"+raw : raw;
    return '"'+text.replaceAll('"','""')+'"';
  };
  return rows.map(row=>row.map(field).join(',')).join('\r\n')+'\r\n';
}

export function setTools(filename,rows) {
  const copy=document.getElementById('copy-view');
  const link=document.getElementById('share');
  const save=document.getElementById('save-view');
  copy.textContent='Copy link';
  copy.onclick=async()=>{
    const address=link.href;
    try {
      await navigator.clipboard.writeText(address);
      if(address===link.href)copy.textContent='Link copied ✓';
    } catch {
      if(address===link.href) {
        copy.textContent='Copy the link below';
        link.focus();
      }
    }
  };
  save.onclick=()=>{
    const url=URL.createObjectURL(new Blob(['\uFEFF',csvText(rows)],{type:'text/csv;charset=utf-8'}));
    const anchor=document.createElement('a');
    anchor.download=filename+'.csv';
    anchor.href=url;
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  };
}
