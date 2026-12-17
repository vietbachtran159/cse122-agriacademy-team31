// Các bài tập dùng ví dụ riêng. Không tự thay đổi vật tư hay năng suất.
(function (V) {
  "use strict";
  const S = V.Sim;
  function timing(s) {
    const range = V.PHASES[s.phase].window;
    const last = Number(range.match(/\d+$/)[0]);
    return "Dự kiến " + range.toLowerCase() + (s.day > last ? " · chậm " + (s.day-last) + " ngày, xem nhật ký" : "");
  }

  function warning(s) {
    const w = s.weather[s.day-1], soil = s.soil;
    if (s.events.pending) return "Có sự kiện cần quyết định.";
    if (s.day >= V.MAX_DAY) return "Hôm nay là ngày cuối.";
    if (S.canHarvest(s)) return "Quả đã có thể hái.";
    if (s.health < 55) return "Cây đang yếu.";
    if (soil.moisture < V.PHASES[s.phase].minMoisture || soil.moisture > 90) return "Cần kiểm tra ẩm đất.";
    if (soil.nutrients < 24 || soil.nutrients > 85) return "Kiểm tra dinh dưỡng.";
    if (Math.max(s.hidden.pest,s.hidden.disease) >= 40) return "Có dấu hiệu dịch hại.";
    if (w.temp > 34 || w.temp < 18 || w.type === "heavy") return "Thời tiết bất lợi.";
    return "";
  }

  function skip(s,limit) {
    const start = s.day, phase = s.phase;
    let reason = "";
    while (s.status === "active" && s.day-start < limit) {
      reason = warning(s);
      if (reason) break;
      const result = S.advanceDay(s);
      if (!result.ok || result.ended) { reason = result.message || "Vụ đã kết thúc."; break; }
      if (s.phase !== phase) { reason = "Bắt đầu giai đoạn " + V.PHASES[s.phase].name; break; }
    }
    return {days:s.day-start, reason:reason || warning(s) || "Đã đến ngày " + s.day};
  }

  function signals(s) {
    const dry = s.soil.moisture < V.PHASES[s.phase].minMoisture;
    return {dry, wet:s.soil.moisture>90, pale:s.soil.nutrients<24,
      holes:s.hidden.pest>=30, spots:s.hidden.disease>=30, damaged:s.plant.fruitDamage>0};
  }
  function paint(s,img) {
    const a=signals(s);
    img.style.filter = s.phase && a.pale ? "sepia(.46) saturate(.86)" : "";
    img.parentElement.style.boxShadow = a.wet ? "inset 0 -25px 30px #459cce55" :
      a.dry ? "inset 0 -25px 30px #cc893766" : "";
  }
  function panel(s) {
    const a=signals(s);
    const signs=[a.dry && "Đất khô",a.wet && "Đọng nước",a.pale && "Ít dinh dưỡng",
      s.phase && a.holes && "Lá thủng",s.phase && a.spots && "Lá đốm",a.damaged && "Quả tổn thương"].filter(Boolean);
    const leaf = s.phase ? '<svg aria-hidden="true" width="66" height="54" viewBox="0 0 90 66"><g transform="rotate('+(a.dry?24:0)+' 43 33)"><path fill="'+(a.pale?'#bbae42':'#49955a')+'" d="M8 47Q9 4 78 9Q68 64 8 47"/><path d="M4 53L71 14M29 38L30 23M43 29L59 32" stroke="#e5edb8" stroke-width="2" fill="none"/>' +
      (a.holes?'<g fill="#f3f7ed"><circle cx="43" cy="18" r="6"/><circle cx="32" cy="45" r="5"/></g>':'')+
      (a.spots?'<g fill="#753a21" stroke="#e5b64e" stroke-width="2"><circle cx="52" cy="36" r="5"/><circle cx="23" cy="31" r="4"/></g>':'')+'</g></svg>' : '🌱';
    return '<div class="vf"><div class="vf-sample">'+leaf+'<span><b>Quan sát luống</b><br>'+(signs.join(" · ") || "Chưa thấy dấu hiệu rõ")+'</span></div>'+
      '<button class="btn btn--primary btn--sm" data-field type="button" '+(s.events.pending?'disabled':'')+'>'+
      (s.practice?.[s.phase]?'✓ Luyện lại':'Thực hành')+' · '+tasks[s.phase].title+'</button><small>Đã hoàn thành '+(s.practice||[]).filter(Boolean).length+'/6 bài trong vụ</small></div>';
  }

  const tasks = [
    {title:"Canh ẩm",q:"Đất đang ở 48%. Mỗi nấc thêm 8 điểm. Chọn ít nước nhất để đạt 60–75%.",
      options:["1 nấc","2 nấc","3 nấc","4 nấc"],answer:[1],why:"Hai nấc đưa độ ẩm lên 64%. Ba nấc cũng đủ ẩm nhưng tốn hơn."},
    {title:"Chọn cây con",q:"Chọn cả hai cây phù hợp để chuyển ra luống trong ví dụ này.",
      options:["🌱 Thân chắc, lá đều","🥀 Thân mềm, rễ thâm","🌿 Rễ sáng, lá khỏe","🍂 Lá có đốm lan rộng"],answer:[0,2],why:"Ưu tiên cây khỏe, loại riêng cây có dấu hiệu bệnh để kiểm tra."},
    {title:"Tỉa chồi",q:"Đang tạo cây một thân. Chọn chồi nách nằm giữa thân chính và cuống lá.",
      art:'<svg viewBox="0 0 260 128" width="100%" role="img" aria-label="A ở đỉnh thân, B mọc giữa thân và lá, C trên cuống lá"><path d="M98 124V20M98 100L204 58M98 100L140 41" stroke="#387741" stroke-width="7" fill="none"/><path d="M138 47Q132 21 164 24Q160 46 138 47M192 63Q213 32 243 53Q224 79 192 63" fill="#71ac50"/><g font-size="18" font-weight="bold" fill="#173d32"><text x="75" y="21">A</text><text x="167" y="26">B</text><text x="215" y="93">C</text></g></svg>',
      options:["A","B","C"],answer:[1],why:"B là chồi nách. A là ngọn chính, C là lá."},
    {title:"Chọn giờ rung hoa",q:"Theo bài 9, chọn hai mốc thuộc khung 8 giờ 30 đến 10 giờ 30.",
      options:["06:30","09:00","10:15","13:00"],answer:[1,2],why:"09:00 và 10:15 nằm trong khung thực hành của bài 9."},
    {title:"Tìm quả nghi bị sâu",q:"Chọn hai quả cần kiểm tra trước vì có dấu hiệu bị đục.",
      options:["🟢 Vỏ nguyên","🍅 Lỗ có vụn nâu","🍅 Lỗ kèm vết thối","🟠 Chuyển màu đều"],answer:[1,2],why:"Tách quả có lỗ để kiểm tra. Màu vỏ riêng lẻ chưa đủ kết luận có sâu."},
    {title:"Phân loại",q:"Chọn các quả lành đạt ngưỡng bán tốt nhất 85–100% trong game.",
      options:["🍅 91% · lành","🟠 70% · lành","🍅 98% · nứt","🍅 86% · lành"],answer:[0,3],why:"Độ chín cao chưa đủ, cần kiểm tra cả tổn thương quả."}
  ];

  function open(s,changed) {
    const phase=s.phase, task=tasks[phase], selected=new Set();
    const box=document.createElement("dialog");
    box.className="vf-dialog";
    box.setAttribute("aria-labelledby","vf-title");
    box.innerHTML='<form method="dialog"><button class="btn btn--ghost btn--sm" style="float:right">Đóng</button></form>'+
      '<small>THỰC HÀNH '+(phase+1)+'/6 · TÌNH HUỐNG MẪU</small><h2 id="vf-title">'+task.title+'</h2><p>'+task.q+'</p>'+(task.art||'')+
      '<div class="vf-grid">'+task.options.map((x,i)=>'<button type="button" aria-pressed="false" data-pick="'+i+'">'+x+'</button>').join('')+
      '</div><p role="status">Chọn '+task.answer.length+' đáp án. Không trừ vật tư.</p><button class="btn btn--primary" data-check>Kiểm tra</button>';
    document.body.appendChild(box);
    box.addEventListener("close",()=>box.remove(),{once:true});
    // Chọn trực tiếp trên sơ đồ hoặc dùng các nút bên dưới bằng bàn phím.
    if (phase===2) {
      const svg=box.querySelector("svg");
      ["98,20","148,35","217,58"].forEach((point,i)=>{
        const circle=document.createElementNS("http://www.w3.org/2000/svg","circle");
        circle.setAttribute("cx",point.split(",")[0]);
        circle.setAttribute("cy",point.split(",")[1]);
        circle.setAttribute("r","17");
        circle.setAttribute("fill","transparent");
        circle.style.cursor="pointer";
        circle.onclick=()=>box.querySelector('[data-pick="'+i+'"]').click();
        svg.append(circle);
      });
    }
    if (phase===0) {
      box.querySelector(".vf-grid").insertAdjacentHTML("beforebegin",
        '<div class="vf-meter"><i style="width:48%"></i></div><output>48% · vùng mục tiêu 60–75%</output>');
    }
    const result=box.querySelector('[role=status]');
    box.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.pick);
      if(selected.has(i)) selected.delete(i);
      else if(task.answer.length===1) {
        selected.clear();
        box.querySelectorAll("[data-pick]").forEach(other=>other.setAttribute("aria-pressed","false"));
        selected.add(i);
      }
      else if(selected.size<task.answer.length) selected.add(i);
      else {result.textContent="Bấm lại một ô để bỏ chọn trước.";return;}
      b.setAttribute("aria-pressed",String(selected.has(i)));
      if (phase===0) {
        const level=48+(selected.size ? (i+1)*8 : 0);
        box.querySelector(".vf-meter i").style.width=level+"%";
        box.querySelector("output").textContent=level+"% · vùng mục tiêu 60–75%";
      }
      if (phase===2) box.querySelectorAll("circle").forEach((c,j)=>c.setAttribute("stroke",selected.has(j)?"#ce7320":"none"));
      result.textContent="Đã chọn "+selected.size+"/"+task.answer.length;
    });
    box.querySelector('[data-check]').onclick=function(){
      if(!task.answer.every(i=>selected.has(i))){
        result.textContent="Thử lại nhé. "+task.why;
        return;
      }
      s.practice ||= Array(6).fill(false);
      if(!s.practice[phase]){
        s.practice[phase]=true;
        V.util.log(s,"Hoàn thành thực hành: "+task.title,"success");
        changed();
      }
      result.textContent="Chính xác! "+task.why;
      box.querySelectorAll('[data-pick]').forEach(b=>b.disabled=true);
      this.textContent="Về vườn";
      this.onclick=()=>box.close();
    };
    box.showModal();
  }
  V.Field={panel,paint,open,timing,skip};
})(window.VuonAo);
