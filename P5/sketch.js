// Music: change this to the code after "v=" in any YouTube link
const VIDEO_ID = "3Rh1hhszO8M";

// Photos are searched on Wikimedia Commons while the sketch runs
const SEARCH = {
  lot: "empty parking lot",
  cloud: "cumulus clouds blue sky",
  horses: "horses grazing meadow",
  hay: "hay bales field",
  mountain: "mountain forest landscape",
  lake: "alpine lake pine forest",
  autumn: "autumn forest trees",
  desert: "Nevada desert landscape",
  city: "city skyline night",
};
const pics = {};

// [photo, x, y, width, height] for each cut-out, on an 800px-tall world
const COLLAGE = [
  // countryside
  ["cloud", 1100, 0, 700, 230],
  ["cloud", 1750, 30, 800, 200],
  ["cloud", 2500, 0, 650, 260],
  ["mountain", 1050, 220, 900, 300],
  ["horses", 1850, 240, 900, 300],
  ["mountain", 2650, 260, 700, 320],
  ["hay", 1100, 390, 850, 260],
  ["lake", 1850, 430, 800, 250],
  ["cloud", 2400, 170, 600, 220],
  ["autumn", 1050, 500, 700, 170],
  ["hay", 1550, 420, 380, 250],
  ["lake", 2500, 450, 750, 230],
  ["autumn", 2000, 540, 900, 140],
  // desert
  ["cloud", 3400, 20, 800, 250],
  ["desert", 3300, 230, 1000, 450],
  ["mountain", 4100, 260, 800, 300],
  ["desert", 4400, 350, 900, 330],
  ["cloud", 4600, 40, 700, 230],
  // city
  ["city", 5250, 200, 900, 480],
  ["city", 6000, 120, 800, 560],
  ["cloud", 5500, 10, 700, 220],
  ["city", 6650, 260, 800, 420],
];
const LOOP = 6500,
  START = 1050; // countryside → desert → city, then repeats

let worldX = 0,
  wheel = 0,
  player,
  ready = false,
  soundOn = false;

function setup() {
  createCanvas(windowWidth, windowHeight);
  for (const key in SEARCH) findPhoto(key, SEARCH[key]);

  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  document.body.appendChild(tag);
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player("player", {
      width: 220,
      height: 200,
      videoId: VIDEO_ID,
      playerVars: { playsinline: 1, loop: 1, playlist: VIDEO_ID },
      events: {
        onReady: () => {
          ready = true;
          label("Click to turn on sound");
        },
        onError: (e) => label("YouTube error " + e.data),
      },
    });
  };
  document.getElementById("sound").onclick = (e) => {
    if (!ready) return;
    soundOn = true;
    player.playVideo();
    label("Sound on. Drive with ← →");
    e.target.blur();
  };
}

function label(t) {
  document.getElementById("sound").textContent = t;
}

async function findPhoto(key, words) {
  try {
    const url =
      "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*" +
      "&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime&iiurlwidth=960" +
      "&gsrsearch=" +
      encodeURIComponent(words + " filetype:bitmap");
    const data = await (await fetch(url)).json();
    const hit = Object.values(data.query.pages)
      .sort((a, b) => a.index - b.index)
      .find((p) => p.imageinfo[0].mime === "image/jpeg");
    loadImage(hit.imageinfo[0].thumburl, (img) => (pics[key] = img));
  } catch (err) {
    console.log("No photo for " + words, err);
  }
}

// draw an image so it fills a box without stretching
function cover(img, x, y, w, h) {
  const s = max(w / img.width, h / img.height);
  const sw = w / s,
    sh = h / s;
  image(img, x, y, w, h, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh);
}

// a photo cut into a wobbly paper shape
function blob(key, x, y, w, h, seed) {
  drawingContext.save();
  beginShape();
  for (let i = 0; i < 15; i++) {
    const a = ((i % 12) / 12) * TWO_PI;
    const r = 0.45 + noise(seed, i % 12) * 0.2;
    curveVertex(x + w / 2 + cos(a) * w * r, y + h / 2 + sin(a) * h * r);
  }
  noStroke();
  fill("#6aa9e0");
  endShape();
  drawingContext.clip();
  if (pics[key]) cover(pics[key], x - w * 0.1, y - h * 0.1, w * 1.2, h * 1.2);
  drawingContext.restore();
}

function draw() {
  const dir =
    (keyIsDown(RIGHT_ARROW) ? 1 : 0) - (keyIsDown(LEFT_ARROW) ? 1 : 0) ||
    (mouseIsPressed && mouseY > 240 ? (mouseX > width / 2 ? 1 : -1) : 0);
  const before = worldX;
  worldX = max(0, worldX + dir * 7);
  const moving = worldX !== before;
  wheel += (worldX - before) / 30;

  if (soundOn) {
    const state = player.getPlayerState();
    if (moving && state !== 1 && state !== 3) player.playVideo();
    if (!moving && state === 1) player.pauseVideo();
  }

  const s = height / 800,
    viewW = width / s;
  background("#3f8fd2");
  push();
  scale(s);

  // collage, repeating forever after the parking lot
  for (let lap = 0; START + lap * LOOP < worldX + viewW + 500; lap++) {
    COLLAGE.forEach((c, i) => {
      const x = c[1] + lap * LOOP - worldX;
      if (x < viewW && x + c[3] * 1.2 > -200)
        blob(c[0], x, c[2], c[3], c[4], i + 1);
    });
    highwaySign(3900 + lap * LOOP - worldX);
  }

  // opening parking lot
  const lotW = max(START, viewW);
  if (worldX < lotW) {
    if (pics.lot) cover(pics.lot, -worldX, 0, lotW, 680);
    else {
      fill("#8cc4ee");
      rect(-worldX, 0, lotW, 680);
    }
    fill(255);
    stroke(0, 90);
    strokeWeight(4);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(48);
    text("START DRIVING", viewW / 2 - worldX, 90);
    textSize(32);
    text("←     PRESS     →", viewW / 2 - worldX, 600);
  }

  road();
  car(viewW * 0.22, 735);
  pop();

  function road() {
    noStroke();
    fill("#66666b");
    rect(0, 670, viewW, 130);
    fill(255, 210);
    rect(0, 692, viewW, 3);
    rect(0, 770, viewW, 4);
    for (let x = -(worldX % 160); x < viewW; x += 160) rect(x, 730, 80, 4);
  }
}

function highwaySign(x) {
  noStroke();
  fill("#777");
  rect(x + 30, 430, 14, 250);
  rect(x + 270, 430, 14, 250);
  fill("#17704a");
  stroke(255);
  strokeWeight(5);
  rect(x, 340, 314, 130, 10);
  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(34);
  textStyle(BOLD);
  text("NEXT EXIT\nNOWHERE", x + 157, 408);
}

function car(x, y) {
  push();
  translate(x, y);
  noStroke();
  fill(0, 60);
  ellipse(0, 24, 250, 14);
  fill("#9aa1ab");
  rect(-115, -38, 230, 52, 18, 30, 12, 12);
  quad(-108, -36, -92, -88, 30, -88, 82, -36);
  fill("#2b3440");
  quad(-92, -42, -82, -79, -36, -79, -36, -42);
  quad(-27, -42, -27, -79, 25, -79, 62, -42);
  fill("#c62f2f");
  rect(-115, -30, 8, 22);
  fill("#fff3b0");
  rect(105, -24, 10, 12, 4);
  for (const wx of [-70, 72]) {
    push();
    translate(wx, 12);
    rotate(wheel);
    fill("#17171a");
    circle(0, 0, 54);
    fill("#d5d8dd");
    circle(0, 0, 32);
    stroke("#555");
    strokeWeight(3);
    for (let i = 0; i < 5; i++) {
      rotate(TWO_PI / 5);
      line(0, 0, 0, -14);
    }
    pop();
  }
  pop();
}

function keyPressed() {
  if (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW) return false;
}
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
