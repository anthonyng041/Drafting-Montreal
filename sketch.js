let table;
let particles = [];
let tripQueue = [];
let queueIndex = 0;
const MAX_ACTIVE = 100;
let stations = []; 

// Dynamic boundaries for the map
let minLat = Infinity, maxLat = -Infinity;
let minLon = Infinity, maxLon = -Infinity;

function preload() {
  table = loadTable(
    'bixi_trips.csv',
    'csv',
    'header',
  );
}

function setup() {
  createCanvas(800, 800);
  background(15, 15, 22);
  
  let selectedRows = [];
  // Pass 1: collect every valid row and compute bounds
  for (let i = 0; i < table.getRowCount(); i++) {
    let row = table.getRow(i);
    let startLat = row.getNum('STARTSTATIONLATITUDE');
    let startLon = row.getNum('STARTSTATIONLONGITUDE');
    let endLat = row.getNum('ENDSTATIONLATITUDE');
    let endLon = row.getNum('ENDSTATIONLONGITUDE');
    if (
      Number.isFinite(startLat) &&
      Number.isFinite(startLon) &&
      Number.isFinite(endLat) &&
      Number.isFinite(endLon)
    ) {
      selectedRows.push(row);
      minLat = min(minLat, startLat, endLat);
      maxLat = max(maxLat, startLat, endLat);
      minLon = min(minLon, startLon, endLon);
      maxLon = max(maxLon, startLon, endLon);
    }
  }

  // Add 5% padding so lines don't hit the absolute edge of the canvas
  let latPad = (maxLat - minLat) * 0.05;
  let lonPad = (maxLon - minLon) * 0.05;
  minLat -= latPad; maxLat += latPad;
  minLon -= lonPad; maxLon += lonPad;

  let stationMap = new Map();

  // 2. Generate the particles and unique stations from the sampled rows
  // Pass 2: build station map and fill the trip queue
  for (let row of selectedRows) {
    let startLat = row.getNum('STARTSTATIONLATITUDE');
    let startLon = row.getNum('STARTSTATIONLONGITUDE');
    let startName = row.getString('STARTSTATIONNAME');
    
    let endLat = row.getNum('ENDSTATIONLATITUDE');
    let endLon = row.getNum('ENDSTATIONLONGITUDE');
    let endName = row.getString('ENDSTATIONNAME');
    
    let startTime = row.getNum('STARTTIMEMS');
    let endTime = row.getNum('ENDTIMEMS');
    
    let startX = map(startLon, minLon, maxLon, 0, width);
    let startY = map(startLat, minLat, maxLat, height, 0);
    let endX = map(endLon, minLon, maxLon, 0, width);
    let endY = map(endLat, minLat, maxLat, height, 0);

    if (startName && !stationMap.has(startName)) {
      stationMap.set(startName, { x: startX, y: startY, name: startName });
    }
    if (endName && !stationMap.has(endName)) {
      stationMap.set(endName, { x: endX, y: endY, name: endName });
    }
    
    let duration = endTime - startTime;
    tripQueue.push({ startLat, startLon, endLat, endLon, duration });
  }
  
  // Shuffle so trips don't play in CSV order
  for (let i = tripQueue.length - 1; i > 0; i--) {
    let j = floor(random(i + 1));
    [tripQueue[i], tripQueue[j]] = [tripQueue[j], tripQueue[i]];
  }

  stations = Array.from(stationMap.values());
}

function draw() {
  background(15, 15, 22, 25);
  
  // Drop finished cyclists, then top up from the queue
  particles = particles.filter(p => !p.done);
  let toAdd = min(MAX_ACTIVE - particles.length, 5);
  for (let i = 0; i < toAdd && queueIndex < tripQueue.length; i++) {
    let t = tripQueue[queueIndex++];
    particles.push(new BixiTrip(t.startLat, t.startLon, t.endLat, t.endLon, t.duration));
  }

  for (let p of particles) {
    p.update();
    p.display();
  }

  // --- HOVER INTERACTIVITY ---
  let hoveredStation = null;
  let closestDist = 12;

  for (let s of stations) {
    let d = dist(mouseX, mouseY, s.x, s.y);
    if (d < closestDist) {
      hoveredStation = s;
      closestDist = d; 
    }
  }

  if (hoveredStation) {
    textSize(12);
    let padding = 8;
    let textW = textWidth(hoveredStation.name);
    let boxW = textW + padding * 2;
    let boxH = 24;
    
    let tipX = mouseX + 15;
    let tipY = mouseY + 15;
    if (tipX + boxW > width) tipX = mouseX - boxW - 5;
    if (tipY + boxH > height) tipY = mouseY - boxH - 5;

    fill(20, 20, 30, 220);
    stroke(0, 255, 200, 150);
    strokeWeight(1);
    rectMode(CORNER);
    rect(tipX, tipY, boxW, boxH, 4);

    fill(255);
    noStroke();
    textAlign(LEFT, CENTER);
    text(hoveredStation.name, tipX + padding, tipY + boxH / 2);
    
    fill(0, 255, 200);
    circle(hoveredStation.x, hoveredStation.y, 8);
  }
}

class BixiTrip {
  constructor(sLat, sLon, eLat, eLon, duration) {
    this.startX = map(sLon, minLon, maxLon, 0, width);
    this.endX = map(eLon, minLon, maxLon, 0, width);
    this.startY = map(sLat, minLat, maxLat, height, 0);
    this.endY = map(eLat, minLat, maxLat, height, 0);
    
      this.progress = 0;
      this.done = false;
    
    if (!duration || duration <= 0) {
      this.speed = 0.002; 
    } else {
      this.speed = map(duration, 60000, 1800000, 0.008, 0.001, true); 
    }
  }

  update() {
    if (this.done) return;
    this.progress += this.speed;
    if (this.progress >= 1) {
      this.progress = 1;
      this.done = true;
    }
  }

  display() {
    let currentX = lerp(this.startX, this.endX, this.progress);
    let currentY = lerp(this.startY, this.endY, this.progress);

    // Draw the faint route line
    noFill();
    stroke(0, 150, 255, 15); 
    strokeWeight(1);
    line(this.startX, this.startY, this.endX, this.endY);

    // Draw stations
    fill(255, 50);
    noStroke();
    circle(this.startX, this.startY, 2);
    circle(this.endX, this.endY, 2);

    // Draw moving bike
    fill(0, 255, 200); 
    circle(currentX, currentY, 3);
  }
}