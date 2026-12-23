const form = document.querySelector('#medicine-form');
const nameInput = document.querySelector('#medicine-name');
const result = document.querySelector('#result');
const medicineList = document.querySelector('#medicine-list');
const submitButton = document.querySelector('#submit-button');
const cancelButton = document.querySelector('#cancel-button');

//服薬記録の日付とリストの要素を取得
const historyDate = document.querySelector('#history-date');
const historyList = document.querySelector('#history-list');

let editingMedicine = null;
//
const savedMedicines = localStorage.getItem('medicines');

let displayedDate = new Date().toLocaleDateString('ja-JP');

const medicines = savedMedicines === null ? [] : JSON.parse(savedMedicines).map(medicine => {
    if (typeof medicine === 'string') {
        return {
            name: medicine,
            timing: '未設定',
            quantity: 1
        };
    }

    return medicine;
});

// 既存の薬にIDを付ける
for (const medicine of medicines) {
    medicine.id ??= crypto.randomUUID();
}

localStorage.setItem('medicines', JSON.stringify(medicines));

    // 服薬履歴を読み込む
    const savedHistory = localStorage.getItem('doseHistory');
    const doseHistory = savedHistory === null ? [] : JSON.parse(savedHistory);

    // 以前の服薬履歴を移行する
    if (savedHistory === null) {
        for (const medicine of medicines) {
            for (const date in medicine.records ?? {}) {
                const record = medicine.records[date];

                for (const slot in record) {
                    if (record[slot] === true) {
                        doseHistory.push({
                            medicineId: medicine.id,
                            name: medicine.name,
                            timing: medicine.timing,
                            quantity: medicine.quantity,
                            date: date,
                            slot: slot
                        });
                    }
                }
            }
        }

        localStorage.setItem('doseHistory', JSON.stringify(doseHistory));
}

const timingInput = document.querySelector('#medicine-timing');
const quantityInput  = document.querySelector('#medicine-quantity');

form.addEventListener('submit',(event)=>{
    event.preventDefault();

    const name = nameInput.value.trim();
    const timing = timingInput.value;
    const quantity = Number(quantityInput.value);

    const selectedSlots = document.querySelectorAll('input[name="slot"]:checked');

    const slots = Array.from(selectedSlots).map(slot => {
        return slot.value;
    });

    if(name===''){
        result.textContent = '薬の名前を入力してください';
        return;
    }

    if(slots.length === 0){
            result.textContent = '時間帯を選択してください';
            return;
    }

    /*const item = document.createElement('li');
    item.textContent = name;
    medicineList.append(item);*/

    if(editingMedicine === null){
        const medicine = {

        id: crypto.randomUUID(),
        name: name,
        timing: timing,
        quantity: quantity,
        slots: slots,
        records: {}

        };  

        medicines.push(medicine);
        result.textContent = `${medicine.name}を登録しました`;

    }else{
        editingMedicine.name = name;
        editingMedicine.timing = timing;
        editingMedicine.quantity = quantity;
        editingMedicine.slots = slots;

        result.textContent = `${name}の情報を変更しました`;
    }


    localStorage.setItem('medicines', JSON.stringify(medicines));
    renderMedicines();
    resetForm();
   
});

function addMedicineToList(medicine){

    const item = document.createElement('li');
    item.className = 'medicine-card';

    const info = document.createElement('div');
    info.className = 'medicine-info';

    const title = document.createElement('h3');
    title.textContent = medicine.name;

    const detail = document.createElement('p');
    detail.textContent = `${medicine.timing} | ${medicine.quantity}個`;

    info.append(title, detail);
    item.append(info);

    const today = new Date().toLocaleDateString('ja-JP');

    medicine.records ??={};
    medicine.records[today] ??= {
        morning:false,
        noon:false,
        night:false
    };

    const slots =[
        {key:'morning',label:'朝'},
        {key:'noon',label:'昼'},
        {key:'night',label:'夜'}
    ];

    medicine.slots ??= ['morning', 'noon', 'night'];

    const toggleGroup = document.createElement('div');
    toggleGroup.className = 'toggle-group';

    item.append(toggleGroup);

    for (const slot of slots) {

        if(!medicine.slots.includes(slot.key)){
            continue;
        }

        const label = document.createElement('label');
        const toggle = document.createElement('input');

        toggle.type = 'checkbox';
        toggle.setAttribute('role', 'switch');
        toggle.className = 'toggle';
        toggle.checked = medicine.records[today][slot.key];

        //チェックボックス再入力時の処理(トグルボタンの処理)
       toggle.addEventListener('change', () => {

            if (today !== new Date().toLocaleDateString('ja-JP')) {
                checkDateChange();
                return;
            }

            medicine.records[today][slot.key] = toggle.checked;

            const index = doseHistory.findIndex(record => {
                return record.medicineId === medicine.id
                    && record.date === today
                    && record.slot === slot.key;
            });

            if (toggle.checked && index === -1) {
                doseHistory.push({
                    medicineId: medicine.id,
                    name: medicine.name,
                    timing: medicine.timing,
                    quantity: medicine.quantity,
                    date: today,
                    slot: slot.key
                });
            }

            if (!toggle.checked && index !== -1) {
                doseHistory.splice(index, 1);
            }

            localStorage.setItem('medicines', JSON.stringify(medicines));
            localStorage.setItem('doseHistory', JSON.stringify(doseHistory));

            renderHistory();
        });

        label.append(slot.label, toggle);
        label.className = 'toggle-label';
        toggleGroup.append(label);

        
    }

    const actions = document.createElement('div');
    actions.className = 'medicine-actions';

    item.append(actions);

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = '編集';

    //item.append(' ',editButton);
    actions.append(editButton);

        editButton.addEventListener('click', () => {
        editingMedicine = medicine;

        nameInput.value = medicine.name;
        timingInput.value = medicine.timing;
        quantityInput.value = medicine.quantity;

        const checkboxes = document.querySelectorAll('input[name="slot"]');

        for (const checkbox of checkboxes) {
            checkbox.checked = medicine.slots.includes(checkbox.value);
        }

        submitButton.textContent = '変更を保存';
        cancelButton.hidden = false;
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = "削除";
    //item.append(' ', deleteButton);
    actions.append(deleteButton);

    deleteButton.addEventListener('click',()=>{
        const rows = Array.from(medicineList.children);
        //配列
        const index = rows.indexOf(item);
        //要素番号
        medicines.splice(index,1);
        localStorage.setItem('medicines', JSON.stringify(medicines));
        item.remove();

        if (editingMedicine === medicine) {
            resetForm();
        }
    });

    medicineList.append(item);
}

function renderMedicines(){
    medicineList.replaceChildren();

    for(const medicine of medicines){
        addMedicineToList(medicine);
    }
}

renderMedicines();

function resetForm() {
    editingMedicine = null;
    form.reset();

    submitButton.textContent = '登録する';
    cancelButton.hidden = true;
}

cancelButton.addEventListener('click', resetForm);


historyDate.addEventListener('change',()=>{
    renderHistory();
});

//服薬記録の表示
function renderHistory() {
    historyList.replaceChildren();

    if (historyDate.value === '') {
        return;
    }

    const [year, month, day] = historyDate.value.split('-');
    const date = new Date(year, month - 1, day);
    const dateKey = date.toLocaleDateString('ja-JP');

    const labels = {
        morning: '朝',
        noon: '昼',
        night: '夜'
    };

    for (const record of doseHistory) {
        if (record.date !== dateKey) {
            continue;
        }

        const item = document.createElement('li');

        item.textContent = `${record.name} / ${labels[record.slot]} / ${record.timing} / ${record.quantity}個`;

        historyList.append(item);
    }

    if (historyList.children.length === 0) {
        historyList.textContent = '服薬記録がありません';
    }
}

function checkDateChange() {
    const currentDate = new Date().toLocaleDateString('ja-JP');

    if (currentDate !== displayedDate) {
        displayedDate = currentDate;

        renderMedicines();
    }
}

setInterval(checkDateChange, 1000);

window.addEventListener('focus', checkDateChange);
