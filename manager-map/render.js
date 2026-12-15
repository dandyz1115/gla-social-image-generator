// Map pins and directory numbers use the same regional key, including both European managers.
const locations = [
  [16, 53], [23, 2], [42, 31], [68, 45], [121, 36],
  [77, 20], [103, 5], [-101, 42], [-58, -16], [136, -24],
];
const accents = ["#305d86", "#8d5442", "#97702f", "#417664", "#386c77", "#67578b", "#326d96", "#8a516d", "#805b81", "#386d86"];
const paper = "#f2f6f8", ink = "#172f41", brand = "#005bac";
const cardLayout = [
  [32, 108, 352, 3], [32, 470, 198, 3], [32, 678, 370, 3],
  [698, 374, 211, 3], [698, 595, 141, 3], [698, 746, 141, 3], [698, 897, 151, 3],
  [1364, 108, 252, 2], [1364, 370, 252, 2], [1364, 632, 244, 2], [1364, 886, 162, 2],
];
const cardWidth = 652;
const font = 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif';

export function portraitBounds(face, crop, radius) {
  const scale = 2 * radius * crop.zoom / Math.min(face.naturalWidth, face.naturalHeight);
  const width = face.naturalWidth * scale, height = face.naturalHeight * scale;
  return { width, height, travelX: Math.max(radius, width / 2 - radius), travelY: Math.max(radius, height / 2 - radius) };
}

export function drawPortrait(ctx, face, crop, cx, cy, radius) {
  const { width, height, travelX, travelY } = portraitBounds(face, crop, radius);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "white";
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  ctx.drawImage(face, cx - width / 2 + crop.offsetX * travelX,
    cy - height / 2 + crop.offsetY * travelY, width, height);
  ctx.restore();
}

export function render(ctx, entries, assets) {
  function rect(x,y,w,h,color) { ctx.fillStyle=color; ctx.fillRect(x,y,w,h); }
  function text(value,x,y,size,weight=400,color=ink,width) {
    ctx.fillStyle=color;
    ctx.font=weight+" "+size+"px "+font;
    ctx.fillText(value,x,y,width);
  }
  function pin(x,y,number,radius=14) {
    ctx.fillStyle=accents[number-1];
    ctx.beginPath();
    ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.fill();
    ctx.textAlign="center";
    text(String(number),x,y+5,15,700,"white");
    ctx.textAlign="left";
  }
  rect(0,0,2048,1152,paper);
  rect(0,0,2048,88,"white");
  ctx.drawImage(assets.logo,33,18,147,53);
  rect(207,16,2,56,"#d7e4ea");
  text("GLA区域客户经理地图",231,44,34,700,brand);
  text("GLA REGIONAL ACCOUNT MANAGER MAP",232,70,18,600,"#405e72");

  // The world asset is equirectangular. Crop the polar margins in the overview.
  const mx=698,my=108,mw=652,mh=256;
  const world=assets.world;
  ctx.drawImage(world,0,world.height*10/180,world.width,world.height*145/180,mx,my,mw,mh);
  locations.forEach(([lon,lat],i) => pin(mx+(lon+180)/360*mw,my+(80-lat)/145*mh,i+1,12));

  entries.forEach((entry,i) => {
    const [x,y,height,columns]=cardLayout[i];
    const accent=accents[entry.number-1];
    rect(x,y,cardWidth,height,"white");
    rect(x,y,5,height,accent);
    rect(x+5,y,cardWidth-5,77,accent+"0c");
    pin(x+34,y+25,entry.number);
    text(entry.region,x+57,y+32,23,700,ink,cardWidth-160);
    const contact = entry.name ? entry.name+"   ·   "+entry.email : entry.email;
    text(contact,x+19,y+61,17,600,ink,381);
    text(entry.phone ? "WA: "+entry.phone : "",x+397,y+61,16,400,ink,175);
    const face=entry.avatar || assets[entry.photo];
    drawPortrait(ctx,face,entry,x+610,y+38,31);

    const lines=entry.countries.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
    const rows=Math.ceil(lines.length/columns);
    const cellWidth=(cardWidth-36)/columns;
    ctx.font="400 17px "+font;
    const cells=lines.map(line => {
      if (ctx.measureText(line).width < cellWidth-8) return [line];
      const divider=line.indexOf(" / ");
      return divider < 0 ? [line] : [line.slice(0,divider),line.slice(divider+3)];
    });
    const rowLines=Array.from({length:rows},(_,row) =>
      Math.max(...Array.from({length:columns},(_,col) => cells[col*rows+row]?.length || 0)));
    const lineHeight=Math.min(24,(height-89)/Math.max(1,rowLines.reduce((a,b) => a+b,0)));
    const size=Math.min(17,lineHeight*.86);
    let baseline=y+83+.78*lineHeight;
    rowLines.forEach((count,row) => {
      for (let col=0; col<columns; col++) {
        const left=x+18+col*cellWidth;
        cells[col*rows+row]?.forEach((part,line) =>
          text(part,left,baseline+line*lineHeight,size,400,ink,cellWidth-8));
      }
      baseline+=count*lineHeight;
    });
  });
  rect(0,1064,2048,88,brand);
  text("客户经理工作职责",33,1099,23,700,"white");
  text("MAIN RESPONSIBILITIES OF ACCOUNT MANAGER",235,1099,16,500,"white");
  text("www.glafamily.com",1825,1099,19,600,"white");
  ["① 询盘对接  /  Inquiry Connection","② 日常咨询  /  Daily Consultation","③ 最新产品服务咨询  /  Latest Product and Service Provision","④ 意见反馈处理  /  Feedback Management"].forEach((s,i) =>
    text(s,[33,460,890,1575][i],1133,18,400,"white"));
}
