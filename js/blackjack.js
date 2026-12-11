(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const SUITS = ["♠", "♥", "♦", "♣"];
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const STARTING_CREDITS = 1000;
  let balance = loadBalance();
  let deck = [];
  let player = [];
  let dealer = [];
  let wager = 0;
  let active = false;
  let soundOn = false;
  let audioContext = null;
  let voiceEnabled = false;
  let voiceQueue = [];
  let voicePlaying = false;
  const dealerVoiceFiles = {
    welcome: "WELCOME.mp3",
    placeBets: "PLACE YOUR BETS.mp3",
    noMoreBets: "NO MORE BETS.mp3",
    cardsDealt: "CARDS DEALT.mp3",
    playersTurn: "PLAYER'S TURN.mp3",
    playerHits: "PLAYER HITS.mp3",
    playerStands: "PLAYER STANDS.mp3",
    playerBlackjack: "PLAYER BLACKJACK.mp3",
    playerBusts: "PLAYER BUSTS.mp3",
    dealersTurn: "DEALER'S TURN.mp3",
    playerWins: "PLAYER WINS.mp3",
    dealerWins: "DEALER WINS.mp3"
  };
  function playDealerVoice(key) {
    if (!voiceEnabled || !dealerVoiceFiles[key]) return;
    voiceQueue.push("assets/AUDIO/" + encodeURIComponent(dealerVoiceFiles[key]).replace(/'/g, "%27"));
    playNextDealerVoice();
  }
  let currentDealerAudio = null;
  let lastDealerLine = "THE HOUSE IS WATCHING. PLACE YOUR BET.";
  let commentaryTimer = null;
  const commentary = $("dealerCommentary");
  const commentaryText = $("dealerCommentaryText");
  function showDealerCommentary() {
    if (!commentary || !commentaryText) return;
    commentaryText.textContent = lastDealerLine;
    commentary.classList.remove("is-hiding", "is-visible");
    commentary.setAttribute("aria-hidden", "false");
    void commentary.offsetWidth;
    commentary.classList.add("is-visible");
    clearTimeout(commentaryTimer);
  }
  function hideDealerCommentary() {
    if (!commentary) return;
    commentary.classList.add("is-hiding");
    commentary.classList.remove("is-visible");
    clearTimeout(commentaryTimer);
    commentaryTimer = window.setTimeout(() => {
      commentary.setAttribute("aria-hidden", "true");
      commentary.classList.remove("is-hiding");
    }, 380);
  }
  function setDealerSpeaking(on) {
    if (on) showDealerCommentary();
    else hideDealerCommentary();
  }
  function updateDealerVoiceButton() {
    const button = $("dealerVoiceToggle");
    if (!button) return;
    button.textContent = voiceEnabled ? "🔊" : "🔇";
    button.setAttribute("aria-pressed", String(voiceEnabled));
    button.setAttribute("aria-label", voiceEnabled ? "Mute Spanky dealer voice" : "Play Spanky dealer voice");
    button.title = voiceEnabled ? "Mute Spanky's dealer voice" : "Play Spanky's dealer voice";
  }
  function playNextDealerVoice() {
    if (!voiceEnabled || voicePlaying || !voiceQueue.length) return;
    const src = voiceQueue.shift();
    const audio = new Audio(src);
    currentDealerAudio = audio;
    audio.preload = "auto";
    audio.volume = 1;
    voicePlaying = true;
    setDealerSpeaking(true);
    const finishClip = () => {
      if (currentDealerAudio === audio) currentDealerAudio = null;
      voicePlaying = false;
      setDealerSpeaking(false);
      playNextDealerVoice();
    };
    audio.addEventListener("ended", finishClip, {once:true});
    audio.addEventListener("error", () => {
      console.warn("Spanky dealer voice could not load:", src);
      finishClip();
    }, {once:true});
    audio.play().catch(error => {
      console.warn("Spanky dealer voice playback failed:", error);
      finishClip();
    });
  }
  function clearDealerVoiceQueue() {
    voiceQueue = [];
    if (currentDealerAudio) {
      currentDealerAudio.pause();
      currentDealerAudio.currentTime = 0;
      currentDealerAudio = null;
    }
    voicePlaying = false;
    setDealerSpeaking(false);
  }

  const balanceEl = $("balance");
  const betInput = $("betAmount");
  const messageEl = $("tableMessage");
  const statusEl = $("roundStatus");

  function loadBalance() {
    try {
      const saved = Number(localStorage.getItem("bos-vault-credits"));
      return Number.isFinite(saved) && saved >= 0 ? saved : STARTING_CREDITS;
    } catch (_) { return STARTING_CREDITS; }
  }
  function saveBalance() {
    try { localStorage.setItem("bos-vault-credits", String(balance)); } catch (_) {}
  }
  function fmt(n) { return Math.floor(n).toLocaleString("en-US"); }
  function updateBalance() { balanceEl.textContent = fmt(balance); saveBalance(); }
  function makeDeck() {
    const cards = [];
    for (const suit of SUITS) for (const rank of RANKS) cards.push({suit, rank});
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
  }
  function draw() { if (!deck.length) deck = makeDeck(); return deck.pop(); }
  function cardValue(card) {
    if (["J", "Q", "K"].includes(card.rank)) return 10;
    if (card.rank === "A") return 11;
    return Number(card.rank);
  }
  function score(hand) {
    let total = hand.reduce((sum, card) => sum + cardValue(card), 0);
    let aces = hand.filter(card => card.rank === "A").length;
    while (total > 21 && aces > 0) { total -= 10; aces--; }
    return total;
  }
  function isBlackjack(hand) { return hand.length === 2 && score(hand) === 21; }
  function cardAssetName(card) {
    const suitNames = {"♠":"SPADE","♥":"HEART","♦":"DIAMOND","♣":"CLUB"};
    const suit = suitNames[card.suit];
    if (!suit) return null;
    if (card.rank === "A" && suit === "CLUB") return "A-CLUBS.png";
    if (card.rank === "7" && suit === "HEART") return "7-HEAERT.png";
    return card.rank + "-" + suit + ".png";
  }
  function renderCard(card, hidden = false) {
    const base = "assets/images/cards/faces/";
    if (hidden) return '<div class="card back card-image-wrap" aria-label="Hidden card"><img class="card-art card-back-art" src="' + base + 'card-back.png" alt=""></div>';
    const red = card.suit === "♥" || card.suit === "♦" ? " red" : "";
    const filename = cardAssetName(card);
    const missing = ["10-CLUB.png","10-DIAMOND.png","9-HEART.png","K-DIAMOND.png"];
    if (filename && !missing.includes(filename)) {
      return '<div class="card card-image-wrap' + red + '"><img class="card-art" src="' + base + filename + '" alt="' + card.rank + ' of ' + card.suit + '"></div>';
    }
    return '<div class="card' + red + '"><span class="rank">' + card.rank + '</span><span class="suit">' + card.suit + '</span><span class="corner-bottom">' + card.rank + card.suit + '</span></div>';
  }
  function updateTableSweep() {
    const sweep = $("tableSweepLine");
    if (!sweep) return;
    const parts = [];
    if (dealer.length) parts.push("HOUSE SHOWING · " + (active ? score([dealer[0]]) : score(dealer)));
    document.querySelectorAll(".table-opponent").forEach(el => {
      const name = el.querySelector(".opponent-name")?.textContent?.trim();
      if (name) parts.push(name + " · AI PLAYER");
    });
    if (player.length) parts.push("YOUR TOTAL · " + score(player));
    sweep.textContent = parts.join("     ◆     ");
    sweep.classList.remove("is-sweeping");
    void sweep.offsetWidth;
    sweep.classList.add("is-sweeping");
  }
  function render() {
    const currentBet = Number(betInput.value);
    const validBet = Number.isFinite(currentBet) && currentBet >= 10 && currentBet % 10 === 0 && currentBet <= balance;
    $("refillCredits").hidden = balance >= 10;
    $("playerHand").innerHTML = player.length ? player.map(c => renderCard(c)).join("") : '<div class="empty-card">YOUR SEAT<br>IS WAITING</div>';
    $("dealerHand").innerHTML = dealer.length ? dealer.map((c, i) => renderCard(c, active && i === 1)).join("") : '<div class="empty-card">THE HOUSE<br>AWAITS</div>';
    $("playerScore").textContent = player.length ? "YOUR TOTAL · " + score(player) : "";
    $("dealerScore").textContent = dealer.length ? (active ? "HOUSE SHOWING · " + score([dealer[0]]) : "HOUSE TOTAL · " + score(dealer)) : "";
    $("hitBtn").disabled = !active;
    $("standBtn").disabled = !active;
    $("doubleBtn").disabled = !active || player.length !== 2 || balance < wager;
    $("dealBtn").disabled = active || balance < 10 || !validBet;
    betInput.disabled = active;
    document.querySelectorAll(".quick-bets button,.bet-adjust").forEach(el => el.disabled = active);
    updateTableSweep();
  }
  function say(text, status) {
    lastDealerLine = text;
    messageEl.textContent = text;
    messageEl.classList.remove("is-message-visible");
    void messageEl.offsetWidth;
    messageEl.classList.add("is-message-visible");
    statusEl.textContent = status || (active ? "HAND IN PLAY" : "PLACE YOUR BET");
  }
  function toast(text) {
    const el = $("toast"); el.textContent = text; el.classList.add("show");
    clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2200);
  }
  function playTone(freq = 540, duration = .07, type = "sine") {
    if (!soundOn) return;
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioContext.createOscillator(), gain = audioContext.createGain();
      osc.type = type; osc.frequency.value = freq; gain.gain.setValueAtTime(.045, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + duration);
    } catch (_) {}
  }
  function setBet(value) {
    const max = Math.max(10, Math.min(1000, balance));
    const amount = Math.max(10, Math.min(max, Math.round(Number(value) / 10) * 10 || 10));
    betInput.value = amount;
    document.querySelectorAll(".quick-bets button").forEach(b => b.classList.toggle("selected", Number(b.dataset.bet) === amount));
    render();
  }
  function startRound() {
    const amount = Math.floor(Number(betInput.value));
    if (!Number.isFinite(amount) || amount < 10 || amount % 10 !== 0) return toast("MINIMUM BET IS 10 CREDITS");
    if (amount > balance) return toast("NOT ENOUGH VAULT CREDITS");
    wager = amount; balance -= wager; updateBalance();
    deck = makeDeck(); player = [draw(), draw()]; dealer = [draw(), draw()]; active = true;
    say("THE CARDS ARE ON THE TABLE.", "ROUND IN PLAY"); playTone(480);
    if (isBlackjack(player) || isBlackjack(dealer)) finishNaturals();
    render();
  }
  function finishNaturals() {
    active = false;
    if (isBlackjack(player) && isBlackjack(dealer)) { balance += wager; say("A PUSH. THE HOUSE RESPECTS THE DRAW.", "PUSH"); toast("WAGER RETURNED"); }
    else if (isBlackjack(player)) { balance += wager * 2.5; say("BLACKJACK! THE VAULT PAYS 3:2.", "BLACKJACK"); toast("BLACKJACK · + " + fmt(wager * 1.5)); playTone(880,.2); }
    else { say("THE HOUSE OPENS WITH BLACKJACK.", "HOUSE BLACKJACK"); toast("THE HOUSE TAKES THIS ROUND"); }
    updateBalance();
  }
  function hit() {
    if (!active) return;
    player.push(draw()); playTone(620); playDealerVoice("playerHits");
    if (score(player) > 21) {
      active = false; say("BUST. THE HOUSE CLAIMS THE WAGER.", "BUST"); toast("OVER 21 · WAGER LOST"); playTone(150,.22,"triangle"); playDealerVoice("playerBusts"); playDealerVoice("dealerWins");
    } else if (score(player) === 21) stand();
    render();
  }
  function stand() {
    if (!active) return;
    while (score(dealer) < 17) dealer.push(draw());
    active = false;
    const p = score(player), d = score(dealer);
    if (d > 21 || p > d) {
      const blackjack = isBlackjack(player);
      const payout = blackjack ? wager * 2.5 : wager * 2;
      balance += payout; say(blackjack ? "BLACKJACK! THE VAULT PAYS 3:2." : "YOU BEAT THE HOUSE. COLLECT YOUR CREDITS.", "YOU WIN");
      toast("YOU WIN · + " + fmt(payout - wager)); playTone(780,.18); playDealerVoice(blackjack ? "playerBlackjack" : "playerWins");
    } else if (p === d) {
      balance += wager; say("A PUSH. YOUR WAGER RETURNS TO THE VAULT.", "PUSH"); toast("TIE · WAGER RETURNED");
    } else {
      say("THE HOUSE TAKES THE HAND. COME BACK STRONGER.", "HOUSE WINS"); toast("THE HOUSE WINS"); playTone(150,.22,"triangle"); playDealerVoice("dealerWins");
    }
    updateBalance(); render();
  }
  function doubleDown() {
    if (!active || player.length !== 2 || balance < wager) return;
    balance -= wager; wager *= 2; updateBalance(); player.push(draw()); playTone(700);
    if (score(player) > 21) { active = false; say("DOUBLE DOWN. BUST. THE HOUSE TAKES THE WAGER.", "BUST"); toast("DOUBLE DOWN · BUST"); playDealerVoice("playerBusts"); playDealerVoice("dealerWins"); render(); }
    else { render(); stand(); }
  }
  // Local-only simulated lobby activity. These are demo bots, not real users.
  const botActivities = [
    {label:"PLAYING", cls:"is-playing"},
    {label:"WATCHING", cls:"is-waiting"},
    {label:"BETTING", cls:"is-betting"},
    {label:"ON STAND", cls:"is-waiting"}
  ];
  const botStates = Array.from(document.querySelectorAll(".bot-state"));
  let botTick = 0;
  function updateDemoBots() {
    botStates.forEach((el, index) => {
      const activity = botActivities[(botTick + index * 2) % botActivities.length];
      el.textContent = activity.label;
      el.classList.remove("is-playing","is-waiting","is-betting");
      el.classList.add(activity.cls);
    });
    botTick++;
  }
  if (botStates.length) {
    updateDemoBots();
    window.setInterval(updateDemoBots, 4200);
  }

  $("dealBtn").addEventListener("click", startRound);
  $("hitBtn").addEventListener("click", hit);
  $("standBtn").addEventListener("click", stand);
  $("doubleBtn").addEventListener("click", doubleDown);
  $("betDown").addEventListener("click", () => setBet(Number(betInput.value) - 10));
  $("betUp").addEventListener("click", () => setBet(Number(betInput.value) + 10));
  betInput.addEventListener("input", () => {
    const amount = Number(betInput.value);
    document.querySelectorAll(".quick-bets button").forEach(b => b.classList.toggle("selected", Number(b.dataset.bet) === amount));
    render();
  });
  betInput.addEventListener("change", () => { setBet(betInput.value); render(); });
  $("refillCredits").addEventListener("click", () => {
    if (active) return;
    balance = STARTING_CREDITS;
    updateDealerVoiceButton();
  updateBalance(); setBet(50); render();
    say("YOUR DEMO VAULT HAS BEEN REFILLED.", "CREDITS RESTORED");
    toast("1,000 DEMO CREDITS ADDED");
  });
  document.querySelectorAll(".quick-bets button").forEach(button => button.addEventListener("click", () => setBet(button.dataset.bet)));
  const dealerVoiceButton = $("dealerVoiceToggle");
  if (dealerVoiceButton) dealerVoiceButton.addEventListener("click", () => {
    voiceEnabled = !voiceEnabled;
    updateDealerVoiceButton();
    if (voiceEnabled) { clearDealerVoiceQueue(); playDealerVoice("welcome"); playDealerVoice("placeBets"); }
    else clearDealerVoiceQueue();
  });
  $("soundToggle").addEventListener("click", () => {
    soundOn = !soundOn;
    voiceEnabled = soundOn;
    $("soundToggle").textContent = soundOn ? "SOUND ON" : "SOUND OFF";
    $("soundToggle").setAttribute("aria-pressed", String(soundOn));
    updateDealerVoiceButton();
    if (soundOn) {
      // Start playback directly from the user's click to satisfy browser audio permissions.
      playDealerVoice("welcome");
      playDealerVoice("placeBets");
    } else {
      clearDealerVoiceQueue();
    }
    playTone(600);
  });
  updateBalance(); setBet(50); render();
  say("THE VAULT IS OPEN. PLACE YOUR BET.", "PLACE YOUR BET");
})();