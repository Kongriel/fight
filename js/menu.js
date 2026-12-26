const hud = document.querySelector("#hud");

const ui = document.createElement("section");

document.querySelector("#overlay").append(ui);

ui.id = "fightMenu";

ui.innerHTML = `
  <div id="setup">

    <div class="stepLabel"></div>
    <h1 aria-live="polite">
      VÆLG DIN <em>FIGHTER</em>
    </h1>

    <div class="duel"></div>
    <div class="modeChoice" role="group" aria-label="Spiltype" hidden>
      <button type="button" class="classicMode">KLASSISK</button>
      <button type="button" class="knockoutMode">KNOCKOUT</button>
      <button type="button" class="fightballMode">FIGHTBALL</button>
      <button type="button" class="survivalMode">SURVIVAL</button>
    </div>
    <div class="arenaChoices" hidden></div>
    <div class="ballOptions" role="group" aria-label="Vælg bold" hidden></div>
    <div class="modeHint" hidden></div>

    <p></p>

  </div>

  <h1 id="winner" hidden></h1>

  <div class="actions">

    <button class="stepBack" hidden>← Tilbage</button>
    <label class="stage" hidden>
      BANE
      <select aria-label="Vælg bane"></select>
    </label>

    <label class="rival" hidden>
      MOD
      <select aria-label="Vælg AI-modstander"></select>
    </label>

    <label class="level">
      AI

      <select aria-label="Sværhedsgrad">
        <option>Easy</option>
        <option selected>Medium</option>
        <option>Hard</option>
      </select>
    </label>

    <button class="back" hidden>
      Tilbage til menu
    </button>

    <button class="survive" type="button">SURVIVAL</button>
    <button class="go">
      START FIGHT
    </button>

  </div>
`;

// =====================================================
// MENU ELEMENTER
// =====================================================

const get = (s) => ui.querySelector(s);

const map = get(".stage select");
const difficulty = get(".level select");
const go = get(".go");

const names = ["Samurai Mack", "Anton", "Krüger", "Bathan"];
document.title = names.join(" · ");
const rival = get(".rival select");
let selected = 1, opponent = 0;
let menuStep = 0;

let playing = false;

// =====================================================
// VÆLG BANE
// =====================================================

stages.push(...liveStages.list, ...KnockoutArenas.list, ...Fightball.list);

stages.forEach((s, i) => {
  map.add(new Option(s.name, i));
});

map.onchange = () => {
  KnockoutArenas.prepare(stages[map.selectedIndex]);
  Fightball.prepare(stages[map.selectedIndex]);
  ui.style.setProperty("--map", 'url("' + stages[map.selectedIndex].src + '")');
};

map.onchange();

// =====================================================
// KARAKTERKORT
// =====================================================

const cards = roster.map((fighter, i) => {
  const card = document.createElement("button");

  const idle = fighter.sprites.idle;

  card.className = "pick";
  if (fighter === kruger) card.classList.add("kruger");
  if (fighter === bathan) card.classList.add("bathan");

  card.style.setProperty("--glow", ["#c33842", "#127ebe", "#8434c3", "#da6917"][i]);

  card.style.setProperty("--n", idle.framesMax);

  card.innerHTML = '<span class="portrait"></span>' + "<b>" + names[i] + "</b>" + "<i></i>";

  const portrait = () => {
    card.firstChild.style.backgroundImage = 'url("' + idle.image.src + '")';
  };

  idle.image.onload = () => {
    if (fighter === anton && idle.image.naturalWidth===7488 && idle.image.naturalHeight===900) {
      idle.framesMax=12;
      card.style.setProperty("--n",12);
      const p=card.firstChild.style;
      p.setProperty("--cw","312px");p.setProperty("--ch","450px");
      p.marginLeft="-60px";p.top="60%";p.animationDuration="1s";
      if(fighter.image===idle.image) fighter.framesMax=12;
    }
    portrait();
  };
  if(idle.image.complete)idle.image.onload();

  portrait();

  card.onclick = () => {
    if (menuStep === 1) {
      if (i === selected) return;
      opponent = i;
      rival.value = String(i);
    } else return choose(i);
    renderStep();
  };

  get(".duel").append(card);

  return card;
});

// =====================================================
// VÆLG KARAKTER
// =====================================================

function choose(index) {
  const next = Number(index);
  if (next === opponent) opponent = selected;
  selected = next;
  rival.options.length = 0;
  names.forEach((name, i) => {
    if (i !== selected) rival.add(new Option(name, String(i)));
  });
  rival.value = String(opponent);
  renderStep();
}

function refreshCards() {
  if (roster[selected] === bathan || roster[opponent] === bathan) bathan.loadMoves();
  cards.forEach((card, i) => {
    const chosen = i === (menuStep === 1 ? opponent : selected);
    card.hidden = menuStep === 1 && i === selected;
    card.setAttribute("aria-pressed", String(chosen));
    card.lastChild.textContent = chosen ? "VALGT" : "";
  });
  const moves = SurvivalRun.skills[selected].slice(0,selected===0?1:3);
  get("p").textContent = "A/D  Gå   ·   W  Hop   ·   S  Fald hurtigt   ·   J  Block   ·   " +
    moves.map((name,i)=>"UIO"[i]+"  "+name).join("   ·   ");
}

rival.onchange = () => {
  opponent = Number(rival.value);
  refreshCards();
};

// =====================================================
// VIS MENU
// =====================================================

function showMenu(end) {
  playing = false;
  finished = true;
  getExit.hidden=true;

  ui.hidden = false;

  hud.style.display = "none";
  result.style.display = "none";

  ui.classList.toggle("end", end);

  get("#setup").hidden = end;
  get(".survive").hidden=end;
  get(".level").hidden = true;
  stepBack.hidden = true;

  get("#winner").hidden = !end;
  get(".back").hidden = !end;

  get("#winner").textContent = result.textContent;

  if (end) go.textContent = "RESTART FIGHT";
  else {
    menuStep = 0;
    renderStep();
  }

  go.focus();
}

// =====================================================
// MENU KNAPPER
// =====================================================

const arenaChoices = get(".arenaChoices");
const stepBack = get(".stepBack");
const arenaImages = [];
const arenaCards = stages.map((stage, i) => {
  const b = document.createElement("button");
  b.className = "arenaChoice";
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.fetchPriority = "low";
  arenaImages.push(img);
  const label = document.createElement("span");
  label.textContent = stage.name;
  b.append(img, label);
  b.onclick = () => {
    map.selectedIndex = i;
    map.onchange();
    renderStep();
  };
  arenaChoices.append(b);
  return b;
});

const ballOptions=get(".ballOptions");
const balls=Fightball.list.map((stage,i)=>{
  const button=document.createElement("button");
  button.type="button";
  button.innerHTML='<img alt="" width="44" height="44" src="'+stage.ball+'">'+stage.ballName;
  button.onclick=()=>{Fightball.select(i); renderStep()};
  ballOptions.append(button);
  return button;
});
let modeIndex=0;
const stageMode=s=>s.fightball?2:s.knockout!=null?1:0;
const rememberedStage=[0, stages.indexOf(KnockoutArenas.list[0]), stages.indexOf(Fightball.list[0])];
function visibleStageIndices(){
  return stages.map((_,i)=>i).filter(i=>stageMode(stages[i])===modeIndex);
}
function pickMode(index){
  rememberedStage[modeIndex]=map.selectedIndex;
  modeIndex=index;
  map.selectedIndex=rememberedStage[index];
  map.onchange();
  renderStep();
}
get(".classicMode").onclick=()=>pickMode(0);
get(".knockoutMode").onclick=()=>pickMode(1);
get(".fightballMode").onclick=()=>pickMode(2);
function renderStep() {
  get(".stepLabel").textContent = "TRIN " + (menuStep + 1) + " / 3";
  get("h1").innerHTML = ["VÆLG DIN <em>FIGHTER</em>", "VÆLG DIN <em>MODSTANDER</em>", "VÆLG DIN <em>ARENA</em>"][menuStep];
  get(".duel").hidden = menuStep === 2;
  get("p").hidden = true;
  refreshCards();
  arenaChoices.hidden = menuStep !== 2;
  get(".modeChoice").hidden = menuStep !== 2;
  get(".modeHint").hidden = menuStep !== 2;
  const knockoutSelected=modeIndex===1, ballMode=modeIndex===2;
  ballOptions.hidden=menuStep!==2 || !ballMode;
  balls.forEach((b,i)=>b.setAttribute("aria-pressed", String(Fightball.choice===i)));
  get(".fightballMode").setAttribute("aria-pressed",String(ballMode));
  arenaChoices.classList.toggle("football",ballMode);
  get(".modeHint").textContent=ballMode
    ? "Først til 5 mål  ·  Hop for at heade  ·  Blokér for at parere  ·  Hold ned og angrib for at lobbe"
    : knockoutSelected
    ? "Dobbelthop · " + stages[map.selectedIndex].hint
    : "Bryd skjoldet, og tøm rivalens liv. Først til to vundne runder.";
  get(".classicMode").setAttribute("aria-pressed",String(modeIndex===0));
  get(".knockoutMode").setAttribute("aria-pressed",String(knockoutSelected));
  ui.classList.toggle("chooseArena",menuStep===2);
  arenaChoices.classList.toggle("ko",knockoutSelected);
  arenaCards.forEach((b,i)=>{
    b.hidden=stageMode(stages[i])!==modeIndex;
    if(menuStep===2 && !b.hidden && !arenaImages[i].src) arenaImages[i].src=stages[i].src;
    b.setAttribute("aria-pressed",String(i===map.selectedIndex));
  });
  get(".level").hidden = menuStep !== 1;
  stepBack.hidden = menuStep === 0;
  get(".survive").hidden=menuStep!==0;
  go.textContent = menuStep === 2 ? (ballMode ? "START KAMP" : "START FIGHT") : "NÆSTE →";
}

stepBack.onclick = () => {
  menuStep = Math.max(0, menuStep - 1);
  renderStep();
  go.focus();
};
go.onclick = () => {
  if (ui.classList.contains("end") || menuStep === 2) return startFight();
  menuStep++;
  renderStep();
  go.focus();
};

get(".back").onclick = () => {
  showMenu(false);
};

// =====================================================
// MENU KEYBOARD
// =====================================================

window.addEventListener("keydown", (e) => {
  if (playing || e.target === map || e.target === rival || e.target === difficulty || e.repeat) {
    return;
  }

  if (e.key === "Enter" && e.target === document.body) {
    return go.click();
  }

  if (ui.classList.contains("end")) {
    return;
  }

  if (e.code === "Escape" && menuStep > 0) return stepBack.click();
  if (["KeyA", "KeyD", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();

    const step = e.code === "KeyD" || e.code === "ArrowRight" ? 1 : -1;
    if (menuStep === 2) {
      const indices=visibleStageIndices();
      map.selectedIndex=indices[(indices.indexOf(map.selectedIndex)+step+indices.length)%indices.length];
      map.onchange();
      renderStep();
    } else if (menuStep === 1) {
      const n = rival.options.length;
      rival.selectedIndex = (rival.selectedIndex + step + n) % n;
      rival.onchange();
    } else choose((selected + step + roster.length) % roster.length);

    go.focus();
  }
});


const getExit=document.createElement("button");
getExit.textContent="× Menu";
getExit.id="leaveMatch";
getExit.onclick=()=>{clearInput();showMenu(false)};
document.querySelector("#overlay").append(getExit);
window.addEventListener("keydown",event=>{
  if(playing && Fightball.active && event.code==="Escape")getExit.click();
});
choose(1);

showMenu(false);

requestAnimationFrame(animate);
