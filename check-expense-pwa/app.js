const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzmGRj-xLYEkR16a3nx0DMddQuCfqSNk8BJLbFgcdQXgo1edMWnAbF3CJltyW-iQ2Ug/exec';

// ตั้งค่าวันที่เริ่มต้นเป็นวันนี้
document.getElementById('dateInput').valueAsDate = new Date();

// ลงทะเบียน Service Worker สำหรับ PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
}

function getBadgeClass(result) {
  if (result === 'ผ่าน') return 'pass';
  if (result === 'ไม่ผ่าน') return 'fail';
  return 'wait';
}

// ดึงข้อมูลจาก Google Sheet มาแสดงผล
async function loadRecords() {
  const container = document.getElementById('listContainer');
  try {
    const response = await fetch(SCRIPT_URL);
    const json = await response.json();

    if (json.status !== 'success') throw new Error(json.message);

    const records = json.data;
    document.getElementById('totalCount').textContent = records.length;

    const sum = records.reduce((acc, item) => acc + (Number(item.Amount) || 0), 0);
    document.getElementById('totalAmount').textContent = sum.toLocaleString('th-TH') + ' ฿';

    if (records.length === 0) {
      container.innerHTML = '<p style="text-align:center;color:#64748b;">ยังไม่มีข้อมูลบันทึก</p>';
      return;
    }

    container.innerHTML = records.slice().reverse().map(item => `
      <div class="card">
        <div class="card-header">
          <span>${item.Item_Name}</span>
          <span class="badge ${getBadgeClass(item.Result)}">${item.Result}</span>
        </div>
        <div class="meta">
          วันที่: ${item.Date} | หมวด: ${item.Category} | ค่าใช้จ่าย: <strong>${Number(item.Amount).toLocaleString('th-TH')} ฿</strong>
        </div>
        ${item.Note ? `<div class="note">${item.Note}</div>` : ''}
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:#dc2626;">โหลดข้อมูลไม่สำเร็จ: ${err.message}</p>`;
  }
}

// บันทึกข้อมูลส่งไปยัง Google Sheet
document.getElementById('recordForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.textContent = 'กำลังบันทึกข้อมูล...';

  const formData = new FormData(e.target);
  const payload = Object.fromEntries(formData.entries());

  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const resJson = await response.json();

    if (resJson.status === 'success') {
      e.target.reset();
      document.getElementById('dateInput').valueAsDate = new Date();
      await loadRecords();
    } else {
      alert('เกิดข้อผิดพลาด: ' + resJson.message);
    }
  } catch (err) {
    alert('เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่');
  } finally {
    btn.disabled = false;
    btn.textContent = 'บันทึกข้อมูลลง Sheet';
  }
});

// โหลดข้อมูลครั้งแรก
loadRecords();