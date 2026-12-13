const STORE = 'evjo_money_v1';
let state = { entries:[], deletedEntries:[], assets:0, debts:0, savings:0, currency:'SSP' };

try{
  const s = JSON.parse(localStorage.getItem(STORE) || "{}");
  if(s) state = {...state, ...s};
  if(!Array.isArray(state.entries)) state.entries = [];
  if(!Array.isArray(state.deletedEntries)) state.deletedEntries = [];
}catch(e){}

function save(){
  localStorage.setItem(STORE, JSON.stringify(state));
  render();
}

function fmt(n){
  return Number(n||0).toLocaleString(undefined,{minimumFractionDigits:2, maximumFractionDigits:2});
}

document.getElementById('date').value = new Date().toISOString().slice(0,10);
document.getElementById('todayLabel').textContent = new Date().toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
document.getElementById('currBtn').textContent = state.currency;

function addRecord(){
  const desc = document.getElementById('desc').value.trim();
  const amount = Number(document.getElementById('amount').value);
  if(!desc || !amount) return alert('Enter description and amount');
  state.entries.unshift({
    id: String(Date.now()),
    type: document.getElementById('type').value,
    desc: desc,
    amount: amount,
    category: document.getElementById('category').value,
    date: document.getElementById('date').value
  });
  document.getElementById('desc').value = '';
  document.getElementById('amount').value = '';
  save();
}

function editAssets(){
  const a = prompt('Total Assets?', state.assets);
  if(a !== null) state.assets = Number(a) || 0;
  const d = prompt('Total Debts / Liabilities?', state.debts);
  if(d !== null) state.debts = Number(d) || 0;
  const s = prompt('Savings balance?', state.savings);
  if(s !== null) state.savings = Number(s) || 0;
  save();
}

function changeCurrency(){
  const c = prompt('Currency label? e.g. SSP, USD, KES', state.currency);
  if(c){
    state.currency = c.toUpperCase();
    document.getElementById('currBtn').textContent = state.currency;
    save();
  }
}

function moveToTrash(id){
  const item = state.entries.find(x => String(x.id) === String(id));
  if(!item) return;
  if(!confirm('Move to trash?')) return;
  state.deletedEntries.unshift(item);
  state.entries = state.entries.filter(x => String(x.id) !== String(id));
  save();
}

function restore(id){
  const item = state.deletedEntries.find(x => String(x.id) === String(id));
  if(!item) return;
  state.entries.unshift(item);
  state.deletedEntries = state.deletedEntries.filter(x => String(x.id) !== String(id));
  save();
}

function deleteForever(id){
  if(!confirm('Delete forever?')) return;
  state.deletedEntries = state.deletedEntries.filter(x => String(x.id) !== String(id));
  save();
}

function moveAllToTrash(){
  if(!state.entries.length) return;
  if(!confirm('Move ALL to trash?')) return;
  state.deletedEntries.push(...state.entries);
  state.entries = [];
  save();
}

function exportCSV(){
  let csv = 'Date,Type,Description,Category,Amount\n';
  state.entries.forEach(e => {
    csv += `${e.date},${e.type},"${e.desc}",${e.category},${e.amount}\n`;
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download = 'evjo-records.csv';
  a.click();
}

function render(){
  const q = document.getElementById('search').value.toLowerCase();
  const f = document.getElementById('filter').value;
  let inc = 0, exp = 0, gIn = 0, gOut = 0;

  state.entries.forEach(e => {
    if(e.type === 'income') inc += Number(e.amount);
    if(e.type === 'expense') exp += Number(e.amount);
    if(e.type === 'gift_received'){ gIn += Number(e.amount); inc += Number(e.amount); }
    if(e.type === 'gift_given'){ gOut += Number(e.amount); exp += Number(e.amount); }
  });

  document.getElementById('netWorth').textContent = fmt(inc - exp + Number(state.assets) - Number(state.debts));
  document.getElementById('totalIncome').textContent = fmt(inc);
  document.getElementById('totalExpense').textContent = fmt(exp);
  document.getElementById('savingsBal').textContent = fmt(state.savings);
  document.getElementById('cashBal').textContent = fmt(inc - exp + Number(state.assets) - Number(state.debts) - Number(state.savings));
  document.getElementById('giftIn').textContent = fmt(gIn);
  document.getElementById('giftOut').textContent = fmt(gOut);

  const list = state.entries.filter(e => (f === 'all' || e.type === f) && e.desc.toLowerCase().includes(q));

  document.getElementById('transactions').innerHTML = list.length ? list.map(e => `
    <div class="item">
      <div><b>${e.desc}</b><br><small>${e.date} • ${e.category} • ${e.type.replace('_',' ')}</small></div>
      <div style="text-align:right">
        <b style="color:${(e.type==='income'||e.type==='gift_received') ? '#4ade80' : '#fca5a5'}">${(e.type==='income'||e.type==='gift_received') ? '+' : '-'} ${fmt(e.amount)}</b>
        <div class="actions" style="margin-top:6px"><button class="del" onclick="moveToTrash('${e.id}')">Delete</button></div>
      </div>
    </div>`).join('') : '<div class="empty">No records yet. Add your first money record above.</div>';

  document.getElementById('deletedTransactions').innerHTML = state.deletedEntries.length ? state.deletedEntries.map(e => `
    <div class="item">
      <div><b>${e.desc}</b><br><small>${e.date} • ${e.category}</small></div>
      <div style="text-align:right">
        <b>${fmt(e.amount)}</b>
        <div class="actions" style="margin-top:6px"><button onclick="restore('${e.id}')">Restore</button><button class="del" onclick="deleteForever('${e.id}')">Delete Forever</button></div>
      </div>
    </div>`).join('') : '<div class="empty">Your recycle bin is empty.</div>';
}

render();
