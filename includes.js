const map = L.map('map').setView([52.2297,21.0122],13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

document.getElementById("getLocation").onclick = () => {
  if(navigator.geolocation){
    navigator.geolocation.getCurrentPosition(pos=>{
      const lat=pos.coords.latitude;
      const lon=pos.coords.longitude;
      document.getElementById("latitude").textContent=lat.toFixed(5);
      document.getElementById("longitude").textContent=lon.toFixed(5);
      map.setView([lat,lon],14);
      L.marker([lat,lon]).addTo(map).bindPopup("Tu jesteś!").openPopup();
    });
  } else alert("Geolokalizacja nie jest wspierana.");
};

const targetCanvas = document.getElementById("targetCanvas");
const ctx = targetCanvas.getContext("2d");
const puzzleContainer = document.getElementById("puzzleContainer");

const cols = 4;
const rows = 4;
const rectWidth = 150;
const rectHeight = 100;
const spacing = 5;

const slots = [];
function drawSlots(){
  ctx.clearRect(0,0,targetCanvas.width,targetCanvas.height);
  ctx.fillStyle="green";
  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      const x = 10 + c*(rectWidth+spacing);
      const y = 10 + r*(rectHeight+spacing);
      ctx.fillRect(x,y,rectWidth,rectHeight);
      slots.push({x,y,width:rectWidth,height:rectHeight,filled:false});
    }
  }
}
drawSlots();

document.getElementById('snap').addEventListener('click',()=>{
  L.TileLayer.include({_adjustTilePoint:t=>t});
  leafletImage(map,(err,mapCanvas)=>{
    if(err){ console.error(err); return; }
    generatePuzzlePieces(mapCanvas);
  });
});

function generatePuzzlePieces(imageCanvas){
  const pieceWidth = imageCanvas.width/cols;
  const pieceHeight = imageCanvas.height/rows;
  let pieces = [];

  for(let x=0;x<cols;x++){
    for(let y=0;y<rows;y++){
      const pieceCanvas = document.createElement("canvas");
      pieceCanvas.width = pieceWidth;
      pieceCanvas.height = pieceHeight;
      const pctx = pieceCanvas.getContext("2d");
      pctx.drawImage(imageCanvas, x*pieceWidth, y*pieceHeight, pieceWidth, pieceHeight, 0,0,pieceWidth,pieceHeight);
      pieces.push({src:pieceCanvas.toDataURL(), correctX:x, correctY:y, placed:false});
    }
  }

  for(let i=pieces.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [pieces[i],pieces[j]]=[pieces[j],pieces[i]];
  }

  puzzleContainer.innerHTML="";
  pieces.forEach((p,i)=>{
    const img=document.createElement("img");
    img.src=p.src;
    img.draggable=true;
    img.dataset.index=i;
    puzzleContainer.appendChild(img);

    img.id = "piece-" + i;
    img.addEventListener("dragstart", e => {
    e.dataTransfer.setData("text/plain", e.target.id);
    });
  });

  targetCanvas.addEventListener("dragover",e=>e.preventDefault());
  targetCanvas.addEventListener("drop", e=>{
    e.preventDefault();
    const i = e.dataTransfer.getData("text/plain");
    const piece = pieces[i];
    const rect = targetCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    let nearestSlot = null;
    let minDist = Infinity;
    slots.forEach(slot=>{
      const dx = x-(slot.x+slot.width/2);
      const dy = y-(slot.y+slot.height/2);
      const dist = Math.sqrt(dx*dx + dy*dy);
      if(dist<minDist) { minDist=dist; nearestSlot=slot; }
    });

    if(nearestSlot && !nearestSlot.filled){
        const draggedId = e.dataTransfer.getData("text/plain");
        const draggedEl = document.getElementById(draggedId);
        if(draggedEl && nearestSlot && !nearestSlot.filled){
            ctx.drawImage(draggedEl, nearestSlot.x, nearestSlot.y, nearestSlot.width, nearestSlot.height);
            nearestSlot.filled = true;
            pieces[draggedEl.dataset.index].placed = true;
            if (pieces.every(p => p.placed)) {
				console.log("wszystkie puzzle poprawnie ulozone");
                alert("Gratulacje!!!");
            }
            draggedEl.remove();
    }

      document.querySelectorAll("#puzzleContainer img")[i].remove();
    }
  });
}
