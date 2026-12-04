// LoopMaxPro - the interface of EspWebMedia, born as the full version of EspRadio:
// what there is to watch and to listen to on the web and in the network of a house, with a look
// of its own, on purpose not the look of the console. Three tabs, in this order: the television,
// the media player, the radio.
//   Radio:   the head unit (a display with the station on air and its lamps, two levels, the
//            keys of a radio, the volume knob, ten memories), the equalizer with the spectrum,
//            the stations (one question to more than one directory at once, favourites with
//            categories kept by the device, the last ones listened to)
//   Player:  a deck with a record that turns, and what there is to put on it: the music of the
//            media servers of the house, podcasts, the addresses kept (a folder on the web, a
//            playlist, a feed), the files of the phone or PC that looks at the page
//   TV:      a screen for what the network has to watch: the channels of a list of television,
//            cameras, the films of the media servers and of the folders, pages of other sites
// Eleven looks for the radio, each with a shape of its own (a tuner with its dial, a boombox, a
// jukebox, a clock radio, a cassette player, the spectrum alone...) and a few colours that suit it.
// Spotify is commanded, not played: the page is its remote control. SoundCloud plays in a page of
// its own inside the deck.
// The sound is of the browser: the device keeps favourites and addresses, serves the page, and
// reads for it what a page cannot ask to a network (ui: net.find, net.open). Radio and player
// live outside the components: they play on while the console shows something else. The page
// counts its bytes: everything is drawn by hand. It imports nothing: Preact and the pieces of
// the console come from ctx.

const STYLE = `
.rk { --h:195; --sa:100%; --gn:#2dff7a; --rd:#ff2d43; --am:#ffb020; --k:hsl(var(--h) var(--sa) 62%); --g:hsl(var(--h) var(--sa) 55% / .42); --fc:#08090b;
  --pn:linear-gradient(#17191c,#0e0f11); --bd:#262a30; --ln:#2a2e35; --ink:#e8edf4; --mut:#7f8894; --dp:linear-gradient(#06080b,#000); --dn:#fff;
  --ds:hsl(var(--h) var(--sa) 78%); --kb:linear-gradient(#22252a,#131417); --kc:#c9d1db; --lo:#050607; --rw:#101215; --on:#fff;
  color:var(--ink); display:grid; gap:10px; min-width:0; padding:10px; border-radius:16px; border:1px solid var(--bd); background:var(--fc);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.05),0 10px 26px rgba(0,0,0,.45); }
.rk-amp { --h:41; --gn:#39d353; --rd:#ff3b30; --k:hsl(var(--h) var(--sa) 50%); --g:hsl(var(--h) var(--sa) 50% / .4);
  --fc:#0d0c0a repeating-linear-gradient(45deg,rgba(255,255,255,.028) 0 2px,transparent 2px 5px);
  --pn:linear-gradient(#2c2a26,#181715); --bd:#000; --ln:#000; --ink:#f3e9d2; --mut:#a3977f; --dp:#150b02; --dn:var(--k); --ds:hsl(var(--h) var(--sa) 45%);
  --kb:linear-gradient(#3b3833,#1d1b18); --kc:#f3e9d2; --lo:#0f0d0b; --rw:#1b1917; --on:#141005; box-shadow:inset 0 0 0 2px #26221c,inset 0 0 0 3px rgba(184,137,43,.45); }
.rk-neo { --h:187; --hm:calc(var(--h) + 125); --k:hsl(var(--h) var(--sa) 55%); --g:hsl(var(--h) var(--sa) 55% / .42); --bd:hsl(var(--hm) var(--sa) 58%); --ln:#5b2c80;
  --ink:#f4eaff; --mut:#a892c8; --dp:#07030d; --dn:hsl(var(--hm) var(--sa) 71%); --ds:var(--k);
  --fc:radial-gradient(circle at 12% 0,hsl(var(--hm) var(--sa) 58% / .22),transparent 42%),radial-gradient(circle at 90% 100%,hsl(var(--h) var(--sa) 55% / .16),transparent 42%),#0a0612;
  --pn:rgba(20,10,34,.8); --kb:hsl(var(--h) var(--sa) 55% / .05); --kc:var(--k); --lo:#07030d; --rw:rgba(255,255,255,.035); }
.rk-hifi { --h:205; --k:hsl(var(--h) var(--sa) 45%); --g:hsl(var(--h) var(--sa) 50% / .35);
  --fc:#b9bfc7 repeating-linear-gradient(90deg,rgba(255,255,255,.2) 0 1px,transparent 1px 3px); --pn:linear-gradient(#eef0f3,#cfd4da); --bd:#8b929b; --ln:#9aa1aa;
  --ink:#1b2026; --mut:#525b66; --dp:linear-gradient(#051223,#020912); --dn:hsl(var(--h) var(--sa) 82%); --ds:hsl(var(--h) var(--sa) 66%);
  --kb:linear-gradient(#fafbfc,#c3c9d0); --kc:#20262d; --lo:#f4f6f8; --rw:#e2e6ea; box-shadow:inset 0 1px 0 #fff,0 10px 26px rgba(0,0,0,.35); }
.rk-old { --h:36; --k:hsl(var(--h) var(--sa) 52%); --g:hsl(var(--h) var(--sa) 52% / .4);
  --fc:#5a3518 repeating-linear-gradient(92deg,rgba(0,0,0,.14) 0 2px,transparent 2px 7px,rgba(255,220,160,.05) 7px 9px,transparent 9px 15px);
  --pn:#2b1b0f radial-gradient(rgba(255,214,150,.09) 1px,transparent 1.6px) 0 0/5px 5px; --bd:#b8892b; --ln:#7a5730; --ink:#f3e4c4; --mut:#c9ab7c;
  --dp:radial-gradient(ellipse at 50% 130%,hsl(var(--h) var(--sa) 68%),#f6e7bd 72%); --dn:#3a2210; --ds:#6d4a1e;
  --kb:linear-gradient(#f6ecd4,#cdb88c); --kc:#3a2210; --lo:#1f130a; --rw:#33200f; --on:#2a1808; border-radius:22px 22px 12px 12px;
  box-shadow:inset 0 0 0 2px #7a4a22,inset 0 0 0 3px rgba(0,0,0,.4),0 10px 26px rgba(0,0,0,.5); }
.rk-box { --h:8; --k:hsl(var(--h) var(--sa) 55%); --g:hsl(var(--h) var(--sa) 55% / .45);
  --fc:linear-gradient(#d3d6da,#93989f); --pn:#101113 radial-gradient(#2c2e33 1px,transparent 1.6px) 0 0/6px 6px; --bd:#e6e9ed; --ln:#3a3d43;
  --ink:#eef0f3; --mut:#9aa0a8; --dp:#a3b39c; --dn:#131c10; --ds:#2c3b27; --kb:linear-gradient(#f4f6f8,#a1a7af); --kc:#15171a; --lo:#07080a; --rw:#191a1d;
  border-radius:10px; box-shadow:inset 0 2px 0 #fff,inset 0 -3px 0 #6e737a,0 10px 26px rgba(0,0,0,.45); }
.rk-min { --h:215; --k:hsl(var(--h) var(--sa) 50%); --g:transparent; --fc:none; --pn:var(--panel); --bd:var(--line); --ln:var(--line); --ink:var(--text); --mut:var(--muted);
  --dp:none; --dn:var(--text); --ds:var(--muted); --kb:none; --kc:var(--text); --lo:var(--bg2); --rw:none; padding:0; border:0; box-shadow:none; }
.rk * { box-sizing:border-box; }
.rk-p { position:relative; min-width:0; padding:12px; border-radius:12px; border:1px solid var(--bd); background:var(--pn); box-shadow:inset 0 1px 0 rgba(255,255,255,.06); }
.rk-amp .rk-p { box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 6px 16px rgba(0,0,0,.5); }
.rk-amp .rk-p::before { content:""; position:absolute; inset:0; pointer-events:none; border-radius:10px;
  background:radial-gradient(circle at 7px 7px,#8a8478 0 1.5px,#111 2.5px,transparent 3.5px),
    radial-gradient(circle at calc(100% - 7px) 7px,#8a8478 0 1.5px,#111 2.5px,transparent 3.5px),
    radial-gradient(circle at 7px calc(100% - 7px),#8a8478 0 1.5px,#111 2.5px,transparent 3.5px),
    radial-gradient(circle at calc(100% - 7px) calc(100% - 7px),#8a8478 0 1.5px,#111 2.5px,transparent 3.5px); }
.rk-neo .rk-p { box-shadow:0 0 14px hsl(var(--hm) var(--sa) 58% / .32),inset 0 0 22px hsl(var(--hm) var(--sa) 58% / .07); }
.rk-box .rk-p { border-width:2px; border-radius:6px; }
.rk-min .rk-p, .rk-min .rk-b, .rk-min .rk-d, .rk-min .rk-r.now { box-shadow:none; }
.rk-h { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin:0 2px 9px; }
.rk-box [data-rk=amp] .rk-h, .rk-box [data-rk=deck] .rk-h { padding-bottom:6px; border-bottom:3px solid; border-image:linear-gradient(90deg,#ff3b30 0 25%,#ff9500 0 50%,#ffcc00 0 75%,#34c759 0) 1; }
.rk-logo { font:800 .95rem/1 var(--font); letter-spacing:.2em; text-transform:uppercase; color:var(--dn); }
.rk-logo b { color:var(--k); text-shadow:0 0 10px var(--k); }
.rk-amp .rk-logo { font:italic 900 1.3rem/1 Georgia,serif; letter-spacing:0; text-transform:none; background:linear-gradient(#f8d98a,#b8892b);
  -webkit-background-clip:text; background-clip:text; color:transparent; padding-right:4px; }
.rk-old .rk-logo { font:italic 700 1.25rem/1 Georgia,serif; letter-spacing:.02em; text-transform:none; color:#e9c46a; }
.rk-box .rk-logo { font:italic 900 1.1rem/1 var(--font); letter-spacing:.04em; color:#fff; }
.rk-hifi .rk-logo, .rk-hifi .rk-r.now .rk-rn, .rk-old .rk-r.now .rk-rn { color:var(--ink); }
.rk-min .rk-logo { letter-spacing:.06em; }
.rk-amp .rk-logo b, .rk-old .rk-logo b { color:inherit; }
.rk-so .rk-logo b, .rk-so .rk-n, .rk-so .rk-r.now .rk-rn { text-shadow:none; }
.rk-tag { font:700 .58rem var(--mono); letter-spacing:.14em; text-transform:uppercase; color:var(--mut); }
.rk-sp { margin-left:auto; }
.rk-led { display:inline-block; width:8px; height:8px; border-radius:50%; background:var(--ln); flex:none; }
.rk-lp { font:700 .54rem var(--mono); letter-spacing:.12em; padding:2px 5px; border-radius:3px; color:var(--mut); border:1px solid var(--ln); opacity:.55; white-space:nowrap; }
.rk-led, .rk-lp { --c:var(--k); }
.rk-gn { --c:var(--gn); } .rk-rd { --c:var(--rd); } .rk-am { --c:var(--am); }
.rk-led.on, .rk-lp.on { opacity:1; color:#000; border-color:var(--c); background:var(--c); box-shadow:0 0 9px var(--c); }
.rk-lp.rk-rd.on { color:#fff; }
.rk-wait { animation:rk-b 1s ease-in-out infinite; }
.rk-amp .rk-lp:not(.on):not([data-rk]) { display:none; }
.rk-hifi .rk-d .rk-lp:not(.on) { color:#5f7f9f; border-color:#1d3550; }
.rk-old .rk-d .rk-lp:not(.on) { color:#8a6a3c; border-color:#b89a6a; }
.rk-box .rk-d .rk-lp:not(.on) { color:#4b5a45; border-color:#7c8c76; }
@keyframes rk-b { 50% { opacity:.35; } }
.rk-d { position:relative; overflow:hidden; display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px 12px; align-items:center; min-height:92px;
  padding:11px 12px; border-radius:10px; border:1px solid var(--ln); background:var(--dp);
  box-shadow:inset 0 0 calc(16px + var(--lv,0)*34px) hsl(var(--h) var(--sa) 50% / calc(.12 + var(--lv,0)*.3)); }
.rk-d::before { content:""; position:absolute; left:6%; right:6%; bottom:0; height:2px; opacity:calc(.25 + var(--lv,0)*.75);
  background:linear-gradient(90deg,transparent,var(--k),#fff,var(--k),transparent); }
.rk-d::after { content:""; position:absolute; inset:0; pointer-events:none; background:linear-gradient(115deg,rgba(255,255,255,.07) 0 30%,transparent 30.4%); }
.rk-amp .rk-d { border:2px solid #000; box-shadow:inset 0 0 26px hsl(var(--h) var(--sa) 45% / .16),inset 0 0 0 1px #4a3a1a; font-family:var(--mono); }
.rk-amp .rk-d::before, .rk-neo .rk-d::after, .rk-old .rk-d::after, .rk-box .rk-d::before, .rk-box .rk-d::after, .rk-min .rk-d::before, .rk-min .rk-d::after { content:none; }
.rk-amp .rk-d::after { background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.2) 2px 3px); }
.rk-neo .rk-d { border-color:var(--k); box-shadow:0 0 12px var(--g),inset 0 0 calc(14px + var(--lv,0)*30px) hsl(var(--hm) var(--sa) 58% / calc(.14 + var(--lv,0)*.3)); }
.rk-old .rk-d { border:2px solid #b8892b; box-shadow:inset 0 0 calc(14px + var(--lv,0)*22px) rgba(90,50,10,.55); }
.rk-box .rk-d { border:2px solid #23262a; border-radius:4px; box-shadow:inset 0 2px 8px rgba(0,0,0,.35); font-family:var(--mono); }
.rk-min .rk-d { border:0; padding:4px 2px; min-height:0; }
.rk-art { width:58px; height:58px; border-radius:9px; border:1px solid var(--ln); background:var(--lo); object-fit:contain; display:flex; align-items:center;
  justify-content:center; color:var(--mut); }
.rk-n { font-size:1.22rem; font-weight:800; color:var(--dn); text-shadow:0 0 12px var(--k); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rk-neo .rk-n, .rk-neo .rk-logo { text-shadow:0 0 12px var(--dn); }
.rk-old .rk-n { font-family:Georgia,serif; }
.rk-s { font:.76rem var(--mono); color:var(--ds); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:1.1em; margin-top:2px; }
.rk-s.err { color:#ff8a94; white-space:normal; }
.rk-old .rk-s.err, .rk-box .rk-s.err { color:#a3201a; }
.rk-st { display:flex; gap:5px; flex-wrap:wrap; margin-top:6px; }
.rk-lv { grid-column:1 / -1; display:grid; grid-template-columns:auto minmax(0,1fr); gap:3px 7px; align-items:center; font:700 .5rem var(--mono); color:var(--mut); }
.rk-lv i { position:relative; height:6px; background:repeating-linear-gradient(90deg,var(--ln) 0 4px,transparent 4px 6px); }
.rk-box .rk-lv { color:#4b5a45; }
.rk-box .rk-lv i { background:repeating-linear-gradient(90deg,#7f8f79 0 4px,transparent 4px 6px); }
.rk-lv b { position:absolute; inset:0; clip-path:inset(0 100% 0 0); background:linear-gradient(90deg,var(--k) 55%,var(--am) 78%,var(--rd) 93%);
  -webkit-mask:repeating-linear-gradient(90deg,#000 0 4px,transparent 4px 6px); mask:repeating-linear-gradient(90deg,#000 0 4px,transparent 4px 6px); }
.rk-vus { display:flex; gap:6px; }
.rk-vu { width:64px; height:40px; border-radius:5px; background:#f1dfae; border:1px solid #000; box-shadow:inset 0 0 8px rgba(0,0,0,.35); }
.rk-hifi .rk-vu { background:hsl(var(--h) var(--sa) 88%); }
.rk-vu path { fill:none; stroke:#3a2a10; stroke-width:1.5; } .rk-vu path.r { stroke:#c62828; stroke-width:2.5; }
.rk-vu line { stroke:#1a1208; stroke-width:1.6; stroke-linecap:round; transform-origin:30px 36px; transform:rotate(-48deg); }
.rk-vu text { font:700 6px var(--mono); fill:#3a2a10; text-anchor:middle; }
.rk-c { display:flex; gap:8px; flex-wrap:wrap; align-items:center; justify-content:center; margin-top:11px; }
.rk-b { min-width:46px; height:46px; padding:0 10px; border-radius:10px; border:1px solid #000; cursor:pointer; color:var(--kc); background:var(--kb);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -2px 0 var(--g),0 2px 5px rgba(0,0,0,.6); display:inline-flex; align-items:center;
  justify-content:center; gap:6px; font:700 .62rem var(--mono); letter-spacing:.1em; text-decoration:none; }
.rk a.rk-b { color:var(--kc); }
.rk-b:active { transform:translateY(1px); }
.rk-b:disabled { opacity:.4; cursor:default; }
.rk-b:focus-visible, .rk-in:focus, .rk-r:focus-visible, .rk-ch:focus-visible, .rk-sw:focus-visible { outline:2px solid var(--k); outline-offset:1px; }
.rk-b.big { min-width:70px; height:54px; color:var(--k); }
.rk-b.lit { color:#fff; text-shadow:0 0 8px var(--k); box-shadow:inset 0 -2px 0 var(--k),inset 0 0 14px var(--g),0 0 12px var(--g); }
.rk-b.lit .rk-f { fill:currentColor; }
.rk-b.sm { min-width:36px; height:36px; padding:0 7px; border-radius:8px; }
.rk-amp .rk-b { box-shadow:inset 0 1px 0 rgba(255,255,255,.13),0 2px 0 #000; }
.rk-neo .rk-b { border-color:var(--k); box-shadow:0 0 8px var(--g),inset 0 0 8px hsl(var(--h) var(--sa) 55% / .12); }
.rk-neo .rk-b.lit { background:hsl(var(--hm) var(--sa) 58% / .28); border-color:var(--bd); box-shadow:0 0 14px var(--bd); text-shadow:0 0 8px var(--bd); }
.rk-hifi .rk-b { border-color:#7d848d; box-shadow:inset 0 1px 0 #fff,0 1px 2px rgba(0,0,0,.4); }
.rk-old .rk-b { border-color:#5c3d1e; border-radius:50px; box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 2px 3px rgba(0,0,0,.5); }
.rk-box .rk-b { border-radius:4px; border-color:#5d6269; box-shadow:inset 0 1px 0 #fff,0 2px 0 #4a4e55; }
.rk-min .rk-b { border-color:var(--line); }
.rk-so .rk-b.lit, .rk-so .rk-ch.on { color:var(--on); background:var(--k); border-color:var(--k); text-shadow:none; box-shadow:0 0 12px var(--g); }
.rk-k { position:relative; width:64px; height:64px; flex:none; border-radius:50%; filter:drop-shadow(0 0 6px var(--g));
  background:conic-gradient(from 225deg,var(--k) calc(var(--v)*270deg),var(--ln) 0 270deg,#0000 0); }
.rk-k i { position:absolute; inset:5px; border-radius:50%; border:1px solid #000; background:radial-gradient(circle at 35% 28%,#3a3d42,#0b0c0e 72%); }
.rk-k b { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font:700 1.05rem var(--mono); color:var(--dn); }
.rk-k input { position:absolute; inset:0; width:100%; height:100%; margin:0; opacity:0; cursor:ew-resize; }
.rk-box .rk-k b { color:#fff; }
.rk-min .rk-k { filter:none; }
.rk-min .rk-k i { background:var(--panel2); border-color:var(--line); }
.rk-an .rk-k { background:none; filter:none; }
.rk-an .rk-k i { transform:rotate(calc(var(--v)*270deg - 135deg)); background:radial-gradient(circle at 35% 30%,#5a554c,#1a1816 70%);
  box-shadow:0 3px 6px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.2); }
.rk-hifi .rk-k i { background:radial-gradient(circle at 35% 28%,#fff,#9aa1aa 75%); border-color:#6d747d; }
.rk-old .rk-k i { background:radial-gradient(circle at 35% 28%,#fff6dd,#b79c68 75%); border-color:#5c3d1e; }
.rk-an .rk-k i::after { content:""; position:absolute; left:50%; top:4px; width:3px; height:15px; margin-left:-1.5px; border-radius:2px; background:var(--k);
  box-shadow:0 0 6px var(--k); }
.rk-an .rk-k b { inset:auto 0 -13px; display:block; text-align:center; font-size:.56rem; letter-spacing:.12em; color:var(--mut); }
.rk-pr { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); gap:6px; margin-top:14px; }
.rk-pr .rk-b { min-width:0; height:42px; padding:0 3px; flex-direction:column; gap:2px; letter-spacing:0; }
.rk-pr b { color:var(--k); font-size:.8rem; line-height:1; }
.rk-pr small { max-width:100%; font:.54rem var(--font); opacity:.75; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rk-so .rk-pr .lit b { color:inherit; }
.rk-cv { display:block; width:100%; height:80px; border-radius:8px; border:1px solid var(--ln); background:var(--dp); }
.rk-old .rk-cv { background:#1f130a; }
.rk-box .rk-cv { background:#07080a; }
.rk-min .rk-cv { border:0; }
.rk-eqs { display:grid; grid-template-columns:repeat(10,minmax(0,1fr)); gap:2px; margin-top:9px; text-align:center; }
.rk-eqs input { writing-mode:vertical-lr; direction:rtl; width:100%; height:86px; margin:0; accent-color:var(--k); }
.rk-eqs small { display:block; font:.6rem var(--mono); color:var(--mut); }
.rk-off { opacity:.4; }
.rk-note { margin:8px 2px 0; font-size:.78rem; line-height:1.4; color:var(--mut); }
.rk-chips { display:flex; gap:6px; flex-wrap:wrap; align-items:center; }
.rk-ch { font:700 .68rem var(--mono); padding:7px 10px; border-radius:8px; border:1px solid var(--ln); background:var(--lo); color:var(--mut); cursor:pointer;
  display:inline-flex; gap:6px; align-items:center; }
.rk-ch.on { color:#fff; border-color:var(--k); box-shadow:inset 0 0 12px var(--g),0 0 8px var(--g); }
.rk-amp .rk-ch { background:#211f1c; }
.rk-bar { display:flex; gap:6px; margin:9px 0 6px; }
.rk-in { flex:1 1 0; min-width:0; height:42px; padding:0 11px; border-radius:10px; border:1px solid var(--ln); background:var(--lo); color:var(--ink);
  font:1rem var(--font); }
.rk select { flex:none; height:34px; max-width:150px; padding:0 4px; border-radius:8px; border:1px solid var(--ln); background:var(--lo); color:var(--ink);
  font:700 .68rem var(--mono); }
.rk-pk { display:grid; gap:8px; margin-top:6px; padding:8px; border-radius:10px; border:1px solid var(--k); background:var(--lo); scroll-margin-top:110px; }
.rk-pk .rk-chips { max-height:150px; overflow:auto; }
.rk-l { display:grid; gap:4px; margin-top:9px; }
.rk-r { display:grid; grid-template-columns:42px minmax(0,1fr) auto; gap:1px 10px; align-items:center; padding:7px 8px; cursor:pointer; border-radius:10px;
  border:1px solid var(--ln); background:var(--rw); }
.rk-r:hover { border-color:var(--k); }
.rk-r.now { border-color:var(--k); background:linear-gradient(90deg,var(--g),var(--rw) 75%); box-shadow:0 0 12px var(--g); }
.rk-min .rk-r.now { background:none; }
.rk-r img, .rk-r .ph { width:42px; height:42px; border-radius:8px; background:var(--lo); object-fit:contain; grid-row:span 2; display:flex; align-items:center;
  justify-content:center; color:var(--mut); }
.rk-rn { font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rk-r.now .rk-rn { color:var(--dn); text-shadow:0 0 10px var(--k); }
.rk-rs { font:.7rem var(--mono); color:var(--mut); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.rk-lt { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:6px; background:#e5484d; }
.rk-lt.on { background:#3fb950; box-shadow:0 0 6px #3fb950; }
.rk-lt.q { background:none; border:2px solid var(--mut); box-sizing:border-box; }
.rk-pv .rk-lt { margin:0 5px 0 12px; }
.rk-pv .rk-lt:first-child { margin-left:0; }
.rk-r.dim { opacity:.5; }
.rk-pv { display:flex; flex-wrap:wrap; gap:6px 8px; align-items:center; margin-top:9px; }
.rk-pv .rk-s { flex:1 1 auto; margin:0; }
.rk-ra { grid-row:span 2; display:flex; gap:5px; align-items:center; }
.rk-ra select { height:36px; max-width:104px; }
.rk-bars { display:inline-flex; gap:2px; align-items:flex-end; height:11px; margin-right:6px; }
.rk-bars i { width:3px; background:var(--k); box-shadow:0 0 5px var(--k); animation:rk-e .7s ease-in-out infinite alternate; }
.rk-bars i:nth-child(2) { animation-delay:.2s; } .rk-bars i:nth-child(3) { animation-delay:.45s; }
@keyframes rk-e { from { height:3px; } to { height:11px; } }
.rk-e { padding:18px 10px; text-align:center; color:var(--mut); font-size:.84rem; border-radius:10px; border:1px dashed var(--ln); }
.rk-tt { position:relative; width:104px; height:104px; }
.rk-ds { position:absolute; inset:0; border-radius:50%; background:repeating-radial-gradient(circle,#0b0b0d 0 2px,#1c1c20 2px 3px);
  box-shadow:0 3px 10px rgba(0,0,0,.6),inset 0 0 0 1px #000; animation:rk-sp 2.4s linear infinite paused; }
.rk-ds::before { content:""; position:absolute; inset:0; border-radius:50%;
  background:conic-gradient(from 20deg,transparent 0 12%,rgba(255,255,255,.16) 16%,transparent 22% 62%,rgba(255,255,255,.11) 66%,transparent 72%); }
.rk-ds i { position:absolute; inset:31%; border-radius:50%; background:var(--k) center/cover; box-shadow:inset 0 0 0 1px rgba(0,0,0,.5); }
.rk-ds i::after { content:""; position:absolute; inset:42%; border-radius:50%; background:#000; }
.rk-arm { position:absolute; right:4px; top:-3px; width:5px; height:70px; border-radius:3px; background:linear-gradient(90deg,#e3e6ea,#868c94); transform-origin:50% 7px;
  transform:rotate(-26deg); transition:transform .9s ease; box-shadow:1px 2px 4px rgba(0,0,0,.5); }
.rk-arm::before { content:""; position:absolute; left:-5px; top:0; width:15px; height:15px; border-radius:50%; background:#6f757d; box-shadow:inset 0 0 0 3px #3b3f45; }
.rk-arm::after { content:""; position:absolute; left:-3px; bottom:-4px; width:11px; height:17px; border-radius:2px; background:#23262a; }
.rk-tt.on .rk-ds { animation-play-state:running; }
.rk-tt.on .rk-arm { transform:rotate(15deg); }
@keyframes rk-sp { to { transform:rotate(360deg); } }
.rk-tm { grid-column:1 / -1; display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px; align-items:center; font:.7rem var(--mono); color:var(--ds); }
.rk-tm input { width:100%; height:22px; margin:0; accent-color:var(--k); }
.rk-cr { display:flex; gap:4px; flex-wrap:wrap; align-items:center; margin-top:9px; font:700 .7rem var(--mono); color:var(--mut); }
.rk-cr button { padding:5px 7px; border:0; border-radius:6px; background:none; color:var(--k); font:inherit; cursor:pointer; max-width:150px; overflow:hidden;
  text-overflow:ellipsis; white-space:nowrap; }
.rk-juke { --h:330; --k:hsl(var(--h) var(--sa) 58%); --g:hsl(var(--h) var(--sa) 55% / .45); --fc:linear-gradient(#5b1220,#2a0810); --pn:linear-gradient(#3a0d18,#1c060c);
  --bd:#d4af37; --ln:#7a2a3a; --ink:#fbeed0; --mut:#d6a9b0; --dp:#12040a; --dn:#ffe9a8; --ds:hsl(var(--h) var(--sa) 78%); --kb:linear-gradient(#f9e9b0,#c9a23f);
  --kc:#3a1208; --lo:#16060b; --rw:#2a0c14; --on:#2a0808; border-radius:60px 60px 14px 14px; }
.rk-clk { --h:0; --k:hsl(var(--h) var(--sa) 55%); --g:hsl(var(--h) var(--sa) 50% / .4); --fc:#1b1c1f; --pn:linear-gradient(#2c2d31,#151618); --bd:#000; --ln:#3a3c42;
  --dp:#040404; --dn:#f1f3f5; --ds:hsl(var(--h) var(--sa) 62%); }
.rk-wlk { --h:24; --k:hsl(var(--h) var(--sa) 54%); --g:hsl(var(--h) var(--sa) 54% / .4); --fc:#2c4f8a linear-gradient(rgba(255,255,255,.12),transparent 40%);
  --pn:linear-gradient(#2f5596,#1e3868); --bd:#0f1f3d; --ln:#16294d; --ink:#eef3fb; --mut:#a9bbdb; --kb:linear-gradient(#eef0f3,#aab0b9); --kc:#14181d; --lo:#12203c;
  --rw:#24427a; --on:#fff; }
.rk-viz { --h:265; --fc:#07060c; --pn:#0d0b16; --bd:#241d3d; --ln:#2c2548; --dp:#05040a; --lo:#06050b; --rw:#120f1f; }
.rk-lk { display:grid; gap:6px; margin:0 0 9px; padding:6px 8px; border-radius:10px; background:rgba(0,0,0,.62); }
.rk-row { display:flex; gap:6px; align-items:center; overflow-x:auto; scrollbar-width:none; }
.rk-row::-webkit-scrollbar { display:none; }
.rk .rk-lk .rk-ch { flex:none; padding:5px 9px; background:rgba(255,255,255,.07); color:#cfd6df; border-color:rgba(255,255,255,.18); box-shadow:none; }
.rk .rk-lk .rk-ch.on { color:#fff; background:hsl(var(--h) var(--sa) 40%); border-color:transparent; }
.rk-sw { flex:none; width:22px; height:22px; padding:0; border-radius:50%; border:2px solid rgba(255,255,255,.3); background:hsl(var(--c,0) 100% 55%); cursor:pointer;
  color:#fff; font:700 .8rem/1 var(--mono); }
.rk-sw.on { border-color:#fff; box-shadow:0 0 0 2px hsl(var(--c,0) 100% 55%); }
.rk-any { background:none; }
.rk-hue { -webkit-appearance:none; appearance:none; flex:1 1 110px; min-width:100px; height:18px; margin:0; border-radius:9px; border:1px solid rgba(255,255,255,.3);
  background:linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red); }
.rk-hue::-webkit-slider-thumb { -webkit-appearance:none; width:18px; height:18px; border-radius:50%; background:#fff; border:2px solid #000; }
.rk-hue::-moz-range-thumb { width:14px; height:14px; border-radius:50%; background:#fff; border:2px solid #000; }
.rk-fd { flex:1 1 90px; min-width:80px; max-width:240px; height:28px; margin:0; accent-color:var(--k); }
.rk-dial { grid-column:1 / -1; position:relative; display:flex; justify-content:space-between; padding:13px 6px 2px; font:700 .54rem var(--mono); color:var(--ds);
  background:repeating-linear-gradient(90deg,currentColor 0 1px,transparent 1px 5%) 6px 2px / calc(100% - 12px) 8px no-repeat; border-bottom:1px solid; }
.rk-dial i { position:absolute; top:0; bottom:-1px; width:2px; margin-left:-1px; background:var(--rd); box-shadow:0 0 6px var(--rd); transition:left .5s; }
.rk-win { display:flex; align-items:center; justify-content:center; gap:10px; padding:5px; border-radius:6px; border:1px solid #000; background:#0a0a0c; }
.rk-win i { width:24px; height:24px; border-radius:50%; border:3px dashed #d9dde2; box-shadow:0 0 0 3px #2a2c30; animation:rk-sp 2.2s linear infinite paused; }
.rk-win b { flex:1; max-width:90px; height:12px; border-radius:2px; background:#3a2616; }
.rk-win.on i { animation-play-state:running; }
.rk-neo .rk-d { display:block; padding:16px 12px; text-align:center; }
.rk-neo .rk-n { font-size:1.6rem; letter-spacing:.07em; text-transform:uppercase; white-space:normal; animation:rk-fl 6s infinite; }
.rk-neo .rk-st { justify-content:center; margin-bottom:9px; }
.rk-neo .rk-b { border-radius:50px; }
@keyframes rk-fl { 0%,91%,95%,100% { opacity:1; } 93% { opacity:.5; } }
.rk-hifi .rk-d { grid-template-columns:minmax(0,1fr) auto; }
.rk-hifi [data-rk=amp] .rk-c { justify-content:flex-start; gap:5px; }
.rk-hifi [data-rk=amp] .rk-b { min-width:40px; height:34px; border-radius:3px; }
.rk-hifi [data-rk=amp] .rk-k { order:9; margin-left:auto; }
.rk-old [data-rk=amp] .rk-d { display:block; }
.rk-nb { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,3fr) minmax(0,1fr) auto; gap:6px; align-items:center; margin:7px 0 2px; text-align:center; }
.rk-nb .rk-n { font-size:1.05rem; }
.rk-nb small { font:.62rem Georgia,serif; color:var(--ds); opacity:.7; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer; }
.rk-eye { width:30px; height:30px; border-radius:50%; border:2px solid #3a2210; background:radial-gradient(circle,#b6ff3a calc(12% + var(--lv,0)*50%),#0c2a05 calc(18% + var(--lv,0)*55%)); }
.rk-old [data-rk=amp] .rk-c { justify-content:space-between; flex-wrap:nowrap; }
.rk-mid { display:flex; flex:1; gap:6px; flex-wrap:wrap; justify-content:center; }
.rk-old .rk-mid .rk-b { min-width:40px; height:40px; padding:0; font-size:0; }
.rk-tn button { position:absolute; top:0; bottom:0; left:0; width:50%; border:0; background:none; cursor:pointer; }
.rk-tn button + button { left:50%; }
.rk-bb { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:8px; align-items:center; }
.rk-spk { width:58px; height:58px; border-radius:50%; border:2px solid #cfd3d8; background:radial-gradient(circle,#55595f 0 62%,#0c0d0f 64%); }
.rk-spk i { display:block; width:100%; height:100%; border-radius:50%; background:radial-gradient(circle,#000 0 16%,#3b3e44 17% 36%,#17181b 37% 70%,transparent 71%);
  transform:scale(calc(.8 + var(--lv,0)*.22)); }
.rk-bb .rk-d { display:block; min-height:0; padding:7px 9px; }
.rk-bb .rk-win { margin-top:6px; }
.rk-pn { gap:0; flex-wrap:nowrap; }
.rk-pn .rk-b, .rk-pn .rk-b.big { flex:1 1 0; min-width:0; height:50px; padding:0; border-radius:0 0 6px 6px; font-size:0; }
.rk-app { display:grid; gap:9px; justify-items:center; padding:6px 0; text-align:center; }
.rk-app .rk-art { width:128px; height:128px; border-radius:22px; }
.rk-app .rk-n, .rk-app .rk-s { max-width:100%; }
.rk-app .rk-c { margin:0; }
.rk-app .rk-b { min-width:46px; padding:0; border-radius:50%; font-size:0; }
.rk-app .rk-b.big { min-width:64px; height:64px; color:#fff; background:var(--k); border-color:var(--k); }
.rk-arch { position:relative; display:grid; gap:8px; justify-items:center; padding:22px 16px 12px; text-align:center; background:var(--lo);
  border-radius:46% 46% 14px 14px / 34% 34% 14px 14px; }
.rk-arch::before { content:""; position:absolute; inset:0; padding:7px; border-radius:inherit; pointer-events:none;
  background:linear-gradient(90deg,#ff3b30,#ff9500,#ffcc00,#34c759,#19e6ff,#af52de,#ff3b30) 0 0 / 200% 100%;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0); -webkit-mask-composite:xor; mask-composite:exclude; }
.rk-arch.on::before { animation:rk-run 3s linear infinite; }
@keyframes rk-run { to { background-position:200% 0; } }
.rk-card { width:min(100%,280px); padding:6px 10px; border-radius:4px; background:#f6ecd0; border-block:3px solid #c0392b; }
.rk-card .rk-n { color:#2a1808; text-shadow:none; font-family:Georgia,serif; }
.rk-card .rk-s { color:#6d4a1e; }
.rk-juke .rk-pr .rk-b { height:46px; border-radius:23px; }
.rk-snz { width:100%; height:34px; margin-bottom:9px; border-radius:17px 17px 6px 6px; letter-spacing:.3em; }
.rk-clk [data-rk=amp] .rk-d { grid-template-columns:auto minmax(0,1fr); }
.rk-t { font:700 2.8rem/1 var(--mono); color:var(--k); text-shadow:0 0 16px var(--k); }
.rk-t b { animation:rk-b 1s steps(1) infinite; }
.rk-clk [data-rk=amp] .rk-n { font-size:1rem; }
.rk-tape { display:grid; gap:7px; padding:9px; border-radius:10px; border:2px solid #000; background:linear-gradient(#2b2d31,#141517); }
.rk-lbl { padding:5px 9px; border-radius:4px; background:#f4efe1; border-top:9px solid var(--k); }
.rk-lbl .rk-n { color:#222; text-shadow:none; font:700 1.05rem "Segoe Print","Comic Sans MS",cursive; }
.rk-lbl .rk-s { color:#555; }
.rk-tape .rk-win { padding:9px; }
.rk-tape .rk-win i { width:38px; height:38px; }
.rk-wlk [data-rk=amp] .rk-b { height:50px; border-radius:4px; border-bottom:5px solid #000; }
.rk-vz { position:relative; }
.rk-cv.big { height:150px; }
.rk-vz > div { position:absolute; inset:8px 10px auto; pointer-events:none; text-shadow:0 1px 4px #000,0 0 2px #000; }
.rk-bd { display:contents; }
.rk-tv { position:relative; aspect-ratio:16 / 9; overflow:hidden; border-radius:10px; border:3px solid #000; background:#000; box-shadow:0 0 0 1px var(--ln),0 0 18px var(--g); }
.rk-tv video, .rk-tv img, .rk-tv iframe { position:absolute; inset:0; width:100%; height:100%; border:0; object-fit:contain; background:#000; }
.rk-mos { position:absolute; inset:0; display:grid; grid-template-columns:repeat(3,1fr); gap:2px; }
.rk-mos > div { position:relative; overflow:hidden; cursor:pointer; }
.rk-mos iframe { pointer-events:none; }
.rk-mos span, .rk-osd { position:absolute; left:6px; bottom:5px; padding:2px 6px; border-radius:4px; background:rgba(0,0,0,.6); color:#fff; font:700 .62rem var(--mono); }
.rk-osd { inset:10px 10px auto auto; font-size:.8rem; color:#3dff7a; text-shadow:0 0 6px #0f0; pointer-events:none; animation:rk-os 4s forwards; }
.rk-osd b { margin-right:8px; font-size:1.5rem; }
@keyframes rk-os { 0%,70% { opacity:1; } to { opacity:0; } }
.rk-nos { position:absolute; inset:0; display:flex; flex-direction:column; gap:8px; align-items:center; justify-content:center; padding:10px; text-align:center;
  color:#9aa3ad; font-size:.84rem; }
.rk-snow { color:#fff; text-shadow:0 0 6px #000,0 0 2px #000; background-blend-mode:difference; animation:rk-sn .2s infinite alternate;
  background:repeating-radial-gradient(#000 0 .0001%,#fff 0 .0002%) 50% 0 / 2500px 2500px,repeating-conic-gradient(#000 0 .0001%,#fff 0 .0002%) 60% 60% / 2500px 2500px; }
.rk-snow b { padding:4px 10px; background:rgba(0,0,0,.65); font:800 1.05rem var(--mono); letter-spacing:.2em; }
@keyframes rk-sn { to { background-position:50% 0,60% 50%; } }
.rk-sc { width:100%; height:120px; margin-top:9px; border:0; border-radius:8px; }
@media (prefers-reduced-motion:reduce) { .rk-bars i, .rk-wait, .rk-ds, .rk-win i, .rk-neo .rk-n, .rk-arch::before, .rk-snow, .rk-t b { animation:none; } .rk-arm { transition:none; } }
@media (min-width:900px) { .rk-pr { grid-template-columns:repeat(10,minmax(0,1fr)); } .rk-spk { width:104px; height:104px; } }
@media (max-width:560px) {
  .rk { padding:7px; } .rk-min { padding:0; } .rk-p { padding:10px 9px; } .rk-sub { display:none; }
  .rk-d { grid-template-columns:auto minmax(0,1fr); } .rk-vus { grid-column:1 / 3; justify-content:center; }
  .rk-art { width:50px; height:50px; } .rk-n { font-size:1.08rem; } .rk-tt { width:84px; height:84px; } .rk-arm { height:58px; }
  .rk-cv { height:64px; } .rk-ra select { max-width:76px; }
}
`;

const FREQ = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const PRESETS = { flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], rock: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], pop: [-1, 1, 3, 4, 3, 1, 0, -1, -1, -1],
  jazz: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3], classic: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4], voice: [-3, -2, 0, 2, 4, 4, 3, 1, 0, -2],
  bass: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0] };
// The looks. c: the class of each, the car stereo has none; a: needles and a knob with an index;
// s: what is lit is filled; f: a cursor for the volume, not a knob; v: what the volume counts to;
// h: the hue of its lights; p: the few colours that suit it, its own first.
const LOOKS = [
  { c: '', h: 195, v: 30, p: [195, 215, 265, 320, 355, 30, 140] },
  { c: 'rk-amp', a: 1, s: 1, h: 41, v: 11, p: [41, 25, 8, 60, 150] },
  { c: 'rk-neo', h: 187, v: 30, p: [187, 150, 265, 320, 20] },
  { c: 'rk-hifi', a: 1, s: 1, h: 205, v: 40, p: [205, 185, 160, 30, 0] },
  { c: 'rk-old', a: 1, s: 1, h: 36, v: 10, p: [36, 20, 52, 90, 0] },
  { c: 'rk-box', s: 1, f: 1, h: 8, v: 20, p: [8, 30, 50, 140, 205, 300] },
  { c: 'rk-min', s: 1, f: 1, h: 215, v: 100, p: [215, 265, 330, 15, 150] },
  { c: 'rk-juke', s: 1, h: 330, v: 20, p: [330, 15, 45, 190, 275] },
  { c: 'rk-clk', f: 1, h: 0, v: 30, p: [0, 30, 120, 190, 215] },
  { c: 'rk-wlk', s: 1, f: 1, h: 24, v: 10, p: [24, 50, 0, 140, 190] },
  { c: 'rk-viz', f: 1, h: 265, v: 30, p: [265, 195, 320, 140, 30] },
];
// The genres offered before a word is written: names Radio Browser has, each with hundreds of
// stations (counted 2026-10-08). The others come from it while one writes.
const GENRES = ('pop,rock,dance,house,jazz,blues,reggae,soul,funk,disco,metal,punk,indie,alternative,hiphop,rap,rnb,latin,classical,electronic,techno,'
  + 'trance,ambient,chillout,lounge,country,folk,oldies,60s,70s,80s,90s,classic rock,hard rock,italian pop,musica italiana,hits,top 40,news,talk,sports,kids')
  .split(',');
// Words that say nothing of a station: left out when the whole text finds nothing.
const NOISE = /\b(musica|music|radio|stazion[ei]|stations?|genere|fm)\b/g;
// Stations that play when no directory answers: name, address, genre, country. Tried 2026-10-07,
// all in https and all letting the page read their sound.
const RESERVE = [
  ['Rai Radio 1', 'https://icestreaming.rai.it/1.mp3', 'news', 'IT'], ['Rai Radio 2', 'https://icestreaming.rai.it/2.mp3', 'pop', 'IT'],
  ['Rai Radio 3', 'https://icestreaming.rai.it/3.mp3', 'classical', 'IT'], ['Virgin Radio', 'https://icy.unitedradio.it/Virgin.mp3', 'rock', 'IT'],
  ['Radio Freccia', 'https://streamingv2.shoutcast.com/radiofreccia', 'rock', 'IT'],
  ['Rock Antenne', 'https://stream.rockantenne.de/rockantenne/stream/mp3', 'rock', 'DE'],
  ['Radio Paradise', 'https://stream.radioparadise.com/mp3-128', 'eclectic', 'US'],
  ['Radio Paradise Rock', 'https://stream.radioparadise.com/rock-128', 'rock', 'US'],
  ['FIP', 'https://icecast.radiofrance.fr/fip-midfi.mp3', 'eclectic', 'FR'], ['FIP Rock', 'https://icecast.radiofrance.fr/fiprock-midfi.mp3', 'rock', 'FR'],
  ['Radio Swiss Jazz', 'https://stream.srg-ssr.ch/m/rsj/mp3_128', 'jazz', 'CH'], ['Radio Swiss Pop', 'https://stream.srg-ssr.ch/m/rsp/mp3_128', 'pop', 'CH'],
  ['Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'classical', 'CH'],
  ['KEXP', 'https://kexp-mp3-128.streamguys1.com/kexp128.mp3', 'indie', 'US'],
  ['BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'news', 'GB'],
  ['NTS 1', 'https://stream-relay-geo.ntslive.net/stream', 'eclectic', 'GB'],
];

// What this browser keeps for itself: the volume, the equalizer, the look, the last stations.
// Speakers, ears and eyes are of who listens, not of the device.
function ls(key, value) {
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem('rk.' + key));
    localStorage.setItem('rk.' + key, JSON.stringify(value));
  } catch (e) { /* a private window: nothing is kept */ }
  return null;
}
function hid(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
// A text in at most n bytes: the device counts bytes, and a name may be in any alphabet.
function cut(text, n) {
  let s = String(text || '').trim();
  while (new TextEncoder().encode(s).length > n) s = s.slice(0, -1);
  return s;
}
const low = (text) => String(text || '').toLowerCase();
const flag = (k) => (/^[a-z]{2}$/i.test(k || '') ? String.fromCodePoint(...[...k.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : '');
// A station, as the page and the device keep it: i id, n name, u address, l logo, t info, c
// category; h its site, g its genres, uuid its name in Radio Browser.
function station(s) {
  s.n = cut(s.n, 43) || '?';
  s.t = cut([flag(s.k), (s.g || '').split(/[,|]/).map((x) => x.trim()).filter(Boolean).slice(0, 2).join(', '), s.q].filter(Boolean).join(' · '), 59);
  return s;
}
async function getJson(url) {
  const r = await fetch(url, AbortSignal.timeout ? { signal: AbortSignal.timeout(7000) } : {});
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

// ---------------------------------------------------------------- the directories

// Radio Browser has more than one server: the two known here, one at random first, then the
// name that leads to whichever is alive. Found silent, it is left alone for half a minute.
const RB = ['de1', 'de2'].sort(() => Math.random() - 0.5).concat('all');
let rbDown = 0;
async function rb(path) {
  if (Date.now() < rbDown) throw new Error('rb');
  for (let i = 0; i < RB.length; i++) {
    try {
      return await getJson('https://' + RB[0] + '.api.radio-browser.info/json/' + path);
    } catch (e) {
      RB.push(RB.shift());
    }
  }
  rbDown = Date.now() + 30000;
  throw new Error('rb');
}
// The countries that have stations, most first: k code, n name in the language of the console,
// e name in English.
let lands = null;
async function landList(lang) {
  if (!lands) {
    const list = await rb('countries?order=stationcount&reverse=true');
    let names = null;
    try {
      names = new Intl.DisplayNames([lang], { type: 'region' });
    } catch (e) { /* an old browser: the names in English */ }
    lands = list.filter((x) => x.iso_3166_1).map((x) => {
      let n = x.name;
      try {
        n = names.of(x.iso_3166_1) || n;
      } catch (e) { /* a code it does not know */ }
      return { k: x.iso_3166_1, e: x.name, n };
    });
  }
  return lands;
}
let soma = null;
const has = (s, text) => !text || low(s.n + ' ' + (s.g || '')).includes(low(text));
// Each directory: find(q) gives the stations for a question (text, genre, country, order, off),
// forty a page where there are more: then the list has `more`. One that has stations of one
// country only is silent for another.
const SRC = {
  rb: {
    name: 'Radio Browser',
    async find(q) {
      const order = q.order === 'near' ? 'clickcount' : q.order;
      const base = { limit: 40, offset: q.off || 0, hidebroken: true, order, reverse: order !== 'name' };
      // In a page that came by https (the remote console) a browser plays https stations only:
      // the others are not asked for, rather than shown and then refused.
      if (location.protocol === 'https:') base.is_https = true;
      // The place of the device, to the tenth of a degree: enough for the stations around.
      if (q.order === 'near' && typeof q.lat === 'number') Object.assign(base, { geo_lat: q.lat.toFixed(1), geo_long: q.lon.toFixed(1), geo_distance: 90000 });
      else if (q.country) base.countrycode = q.country;
      if (q.genre) Object.assign(base, { tag: q.genre, tagExact: true });
      // The words are looked for in the names and, with no genre chosen, among the genres too.
      const asks = !q.text ? [{}] : q.genre ? [{ name: q.text }] : [{ name: q.text }, { tag: low(q.text) }];
      const got = await Promise.all(asks.map((x) => rb('stations/search?' + new URLSearchParams(Object.assign({}, base, x)))));
      const seen = new Set();
      const all = got.flat().filter((s) => !seen.has(s.stationuuid) && seen.add(s.stationuuid));
      if (got.length > 1) all.sort((x, y) => (order === 'name' ? x.name.localeCompare(y.name) : y[order] - x[order]));
      const list = all.map((s) => station({ i: 'r' + s.stationuuid.replace(/-/g, '').slice(0, 16), uuid: s.stationuuid, n: s.name,
        u: s.url_resolved || s.url, l: s.favicon, h: s.homepage, k: s.countrycode, g: s.tags,
        q: [s.codec !== 'UNKNOWN' && s.codec, s.bitrate || ''].filter(Boolean).join(' '), hls: s.hls }));
      list.more = got.some((l) => l.length > 39);
      return list;
    },
  },
  sf: {
    name: 'SomaFM',
    async find(q) {
      if (q.off || (q.country && q.country !== 'US')) return [];
      soma = soma || (await getJson('https://somafm.com/channels.json')).channels.map((c) => station({ i: 's' + c.id, n: c.title,
        u: 'https://ice1.somafm.com/' + c.id + '-128-mp3', l: c.image, h: 'https://somafm.com/' + c.id + '/', k: 'US', g: c.genre, q: 'MP3 128' }));
      return soma.filter((s) => has(s, q.text) && has(s, q.genre));
    },
  },
  lf: {
    name: 'laut.fm',
    async find(q) {
      if (q.country && q.country !== 'DE') return [];
      // It has no search by name: the words are tried as a genre, and its genres begin with a
      // capital. With an offset the answer is an object with the list inside, without it the list.
      const g = (q.genre || q.text).replace(/(^|[\s-])\S/g, (c) => c.toUpperCase());
      const d = await getJson('https://api.laut.fm/stations' + (g ? '/genre/' + encodeURIComponent(g) : '') + '?limit=40&offset=' + (q.off || 0));
      const list = (d.items || d).map((s) => station({ i: 'l' + s.name, n: s.display_name, u: s.stream_url, l: s.images && s.images.station, h: s.page_url,
        k: 'DE', g: (s.genres || []).join(','), q: 'MP3 128' })).filter((s) => !q.genre || has(s, q.text));
      list.more = (d.items || d).length > 39;
      return list;
    },
  },
  rs: {
    name: '',
    find: async (q) => (q.off ? [] : RESERVE.map((r) => station({ i: 'u' + hid(r[1]), n: r[0], u: r[1], g: r[2], k: r[3] }))
      .filter((s) => has(s, q.text) && has(s, q.genre) && (!q.country || s.k === q.country))),
  },
};
const ORDER = ['rb', 'sf', 'lf', 'rs'];

// ---------------------------------------------------------------- the radio

// One for the page. Two players: one through the equalizer, for the stations that let the page
// read their sound (CORS), one straight to the speakers for the others, which still play.
// ui: what frame() moves, the canvas of the spectrum, the two levels, the display.
// scan: 1 over the list in sight, 2 over the favourites only.
const R = { st: null, state: 'stop', cors: false, err: '', song: '', list: [], zap: '', scan: 0, scanSec: 8, sleep: 0, sleepAt: 0, mute: false,
  vol: 0.7, eq: PRESETS.flat.slice(), pre: 'flat', byp: false, lv: [0, 0], pk: [], skin: '', cols: {}, subs: new Set(), ui: { m: [], cv: null, d: null } };
// The player of the network: a queue of things to listen to, one after the other. Its sound too
// passes through the equalizer when its address lets the page read it. rep: 1 the queue again,
// 2 the same one again. subs: who shows the time, told every second.
const P = { q: [], i: -1, state: 'stop', cors: false, err: '', t: 0, d: 0, shuf: false, rep: 0, rate: 1, bad: 0, subs: new Set() };
const RATES = [1, 1.25, 1.5, 2, 0.75];
// Where a long listening was left, by its address: an episode starts again from there.
const POS = ls('pos') || {};
// What plays on the deck without being of this page: SoundCloud in a page of its own inside it
// (k 'sc'), or the Spotify of the owner on another device (k 'sp'). The keys of the deck are
// told to it, and P.x is what it plays, as an entry of the queue.
const X = { k: '' };
const nop = () => {};
{
  const v = ls('vol');
  const e = ls('eq');
  const h = ls('hue');
  if (typeof v === 'number') R.vol = v;
  if (e && e.length === 10) R.eq = e;
  R.pre = ls('pre') || (e ? '' : 'flat');
  R.byp = !!ls('byp');
  if (LOOKS.some((l) => l.c === ls('look'))) R.skin = ls('look');
  // The colour of the lights, a look each; the one chosen in EspRadio was of the car stereo.
  R.cols = ls('cols') || (typeof h === 'number' ? { '': [h, 100] } : {});
}
const tell = () => R.subs.forEach((fn) => fn());
const tick = () => P.subs.forEach((fn) => fn());
const look = () => LOOKS.find((l) => l.c === R.skin) || LOOKS[0];
// The colour of the lights, hue and saturation: the one chosen, or the one of the look.
const tint = () => R.cols[R.skin] || [look().h, 100];
// What everything drawn with the look wears.
const dress = () => ({ class: 'rk ' + R.skin + (look().a ? ' rk-an' : '') + (look().s ? ' rk-so' : ''),
  style: R.cols[R.skin] ? '--h:' + tint()[0] + ';--sa:' + tint()[1] + '%' : '' });
// True while a sound passes through the equalizer.
const live = () => (R.state === 'play' && R.cors) || (P.state === 'play' && P.cors);
const clock = (sec) => {
  const s = Math.max(0, Math.floor(sec || 0));
  const two = (n) => String(n).padStart(2, '0');
  return (s >= 3600 ? Math.floor(s / 3600) + ':' + two(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + two(s % 60);
};

function bind(el) {
  el.preload = 'none';
  el.addEventListener('playing', () => {
    if (el !== R.el) return;
    clearTimeout(R.tm);
    R.state = 'play';
    tell();
    frame();
    if (R.scan) R.tz = setTimeout(() => next(1, true), R.scanSec * 1000);
  });
  el.addEventListener('waiting', () => {
    if (el !== R.el || R.state !== 'play') return;
    R.state = 'wait';
    tell();
  });
  el.addEventListener('error', () => {
    if (el === R.el && el.getAttribute('src')) fail('down');
  });
  return el;
}

// The equalizer: ten filters in a row, then the spectrum and a level for each channel.
function graph() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (R.ac || !AC) return;
  R.ac = new AC();
  R.a = bind(new Audio());
  R.a.crossOrigin = 'anonymous';
  let node = R.ac.createMediaElementSource(R.a);
  R.f = FREQ.map((hz, i) => {
    const f = R.ac.createBiquadFilter();
    f.type = i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking';
    f.frequency.value = hz;
    f.Q.value = 1.1;
    f.gain.value = R.eq[i];
    node.connect(f);
    node = f;
    return f;
  });
  // Two channels also from a station in mono: a level each.
  const out = R.ac.createGain();
  out.channelCount = 2;
  out.channelCountMode = 'explicit';
  node.connect(out);
  out.connect(R.ac.destination);
  R.an = R.ac.createAnalyser();
  R.an.fftSize = 512;
  R.an.smoothingTimeConstant = 0.78;
  out.connect(R.an);
  const split = R.ac.createChannelSplitter(2);
  out.connect(split);
  R.vu = [0, 1].map((c) => {
    const a = R.ac.createAnalyser();
    a.fftSize = 256;
    split.connect(a, c);
    return a;
  });
}

// From a page in https a station in http is asked in https: many answer there too.
const fit = (url) => (location.protocol === 'https:' ? url.replace(/^http:/, 'https:') : url);

function begin(cors) {
  const el = cors && R.a ? R.a : R.b || (R.b = bind(new Audio()));
  R.el = el;
  R.cors = el === R.a;
  el.volume = R.vol;
  el.muted = R.mute;
  el.src = fit(R.st.u);
  el.play().catch(() => {});
  clearTimeout(R.tm);
  R.tm = setTimeout(() => fail('down'), cors ? 6000 : 9000);
}
function quiet(el) {
  if (!el || !el.getAttribute('src')) return;
  el.pause();
  el.removeAttribute('src');
  el.load();
}
function halt() {
  clearTimeout(R.tm);
  clearTimeout(R.tz);
  clearInterval(R.ts);
  R.el = null;
  quiet(R.a);
  quiet(R.b);
}
function fail(why) {
  // A station that does not let the page read its sound still plays, without the equalizer.
  if (R.cors) {
    R.el = null;
    quiet(R.a);
    begin(false);
    return;
  }
  halt();
  R.state = 'err';
  R.err = /^http:/.test(R.st.u) && location.protocol === 'https:' ? 'http' : why;
  tell();
  // While scanning a silent station is passed over.
  if (R.scan) R.tz = setTimeout(() => next(1, true), 1200);
}

function play(st) {
  // One sound at a time: the player of the network, if it is on, stops.
  if (P.state !== 'stop') pStop();
  if (V.v) V.v.pause();
  halt();
  Object.assign(R, { st, err: '', song: '', state: 'wait' });
  const hls = st.hls || /\.m3u8(\?|$)/i.test(st.u);
  if (hls && !document.createElement('audio').canPlayType('application/vnd.apple.mpegurl')) {
    R.state = 'err';
    R.err = 'hls';
    tell();
    if (R.scan) R.tz = setTimeout(() => next(1, true), 1200);
    return;
  }
  if (!R.byp) graph();
  if (R.ac && R.ac.state === 'suspended') R.ac.resume();
  // On Safari and on every browser of an iPhone an HLS station through the equalizer is silent.
  begin(!R.byp && !(hls && /AppleWebKit/.test(navigator.userAgent) && !/Chrom|Android/.test(navigator.userAgent)));
  // The last ones listened to, the newest first.
  ls('rec', [st].concat((ls('rec') || []).filter((s) => s.i !== st.i)).slice(0, 20));
  // Radio Browser counts who listens: its lists of the most listened come from here.
  if (st.uuid) rb('url/' + st.uuid).catch(() => {});
  // What is on air, from the directories that tell it.
  const song = async () => {
    try {
      if (document.hidden || R.st !== st) return;
      const x = st.i[0] === 's' ? (await getJson('https://somafm.com/songs/' + st.i.slice(1) + '.json')).songs[0]
        : await getJson('https://api.laut.fm/station/' + st.i.slice(1) + '/current_song');
      const text = [x.artist && (x.artist.name || x.artist), x.title].filter(Boolean).join(' - ');
      if (R.st === st && text !== R.song) {
        R.song = text;
        session();
        tell();
      }
    } catch (e) { /* no title this time */ }
  };
  if (/^[sl]/.test(st.i)) {
    song();
    R.ts = setInterval(song, 20000);
  }
  session();
  tell();
}
function stop() {
  halt();
  R.state = 'stop';
  R.scan = 0;
  tell();
}
// Before and after, in the list in sight: the stations found, the favourites, one category.
// A scan of the favourites goes over them, whatever is in sight.
function next(d, auto) {
  if (!auto) R.scan = 0;
  const l = R.scan === 2 ? F.list || [] : R.list;
  if (!l.length) return;
  const i = l.findIndex((s) => R.st && s.i === R.st.i);
  play(l[(i + d + l.length) % l.length]);
}
// The scan, over the list in sight or over the favourites: the same key stops it.
function scan(how) {
  R.scan = R.scan === how ? 0 : how;
  clearTimeout(R.tz);
  if (R.scan) next(1, true);
  else tell();
}
// The buttons of the lock screen and of the headphones: of what is playing, radio or player.
function session() {
  const ms = navigator.mediaSession;
  const x = P.state !== 'stop' && P.q[P.i];
  if (!ms || !window.MediaMetadata || !(x || R.st)) return;
  const art = (x || R.st).l;
  ms.metadata = new MediaMetadata({ title: x ? x.t : R.st.n, artist: x ? x.n || '' : R.song || R.st.t || '', album: 'EspWebMedia',
    artwork: art ? [{ src: art }] : [] });
  [['play', () => (x ? pToggle() : play(R.st))], ['pause', () => (x ? pToggle() : stop())], ['stop', () => (x ? pStop() : stop())],
    ['previoustrack', () => (x ? pNext(-1) : next(-1))], ['nexttrack', () => (x ? pNext(1) : next(1))]]
    .forEach(([name, fn]) => {
      try {
        ms.setActionHandler(name, fn);
      } catch (e) { /* not on this browser */ }
    });
}
function setVol(v) {
  R.vol = v;
  ls('vol', v);
  if (R.el) R.el.volume = v;
  if (P.el) P.el.volume = v;
  if (V.v) V.v.volume = v;
  if (X.k) X.vol(R.mute ? 0 : v);
  tell();
}
function setMute() {
  R.mute = !R.mute;
  if (R.el) R.el.muted = R.mute;
  if (P.el) P.el.muted = R.mute;
  if (V.v) V.v.muted = R.mute;
  if (X.k) X.vol(R.mute ? 0 : R.vol);
  tell();
}
function setEq(gains, pre) {
  R.eq = gains;
  R.pre = pre;
  ls('eq', gains);
  ls('pre', pre);
  if (R.f) R.f.forEach((f, i) => { f.gain.value = gains[i]; });
  tell();
}
// The equalizer in or out: what is playing starts again through the other player, a file from
// where it was.
function setByp() {
  R.byp = !R.byp;
  ls('byp', R.byp);
  if (R.st && R.state !== 'stop') play(R.st);
  else if (P.state === 'play' || P.state === 'wait') pPlay(P.i, P.t);
  else tell();
}
function setSleep() {
  const steps = [0, 15, 30, 60, 90];
  R.sleep = steps[(steps.indexOf(R.sleep) + 1) % steps.length];
  R.sleepAt = R.sleep ? Date.now() + R.sleep * 60000 : 0;
  clearTimeout(R.tl);
  if (R.sleep) {
    R.tl = setTimeout(() => {
      R.sleep = R.sleepAt = 0;
      stop();
      pStop();
    }, R.sleep * 60000);
  }
  tell();
}
// The look, and the colour of the lights of the look in use: without a hue, the one of the look.
function setLook(c) {
  R.skin = c;
  R.pk = [];
  ls('look', c);
  tell();
  frame();
}
function setTint(h, sa) {
  if (h === undefined) delete R.cols[R.skin];
  else R.cols[R.skin] = [h, sa];
  ls('cols', R.cols);
  tell();
  frame();
}

// The spectrum: bars of segments in the colours of the look. Some looks show the unlit ones
// too, and a cap stays a moment where a bar arrived.
function paint(cv, bins) {
  const g = cv.getContext('2d');
  const w = cv.width;
  const h = cv.height;
  const n = w < 500 ? 24 : 40;
  const bw = w / n;
  const sh = h / 12;
  const c = R.skin;
  const [hue, sa] = tint();
  const col = (x, l) => 'hsl(' + x + ' ' + sa + '% ' + l + '%)';
  const dim = { '': '#14171c', 'rk-neo': '#1c0f2c', 'rk-hifi': '#0c1c30', 'rk-box': '#17191c' }[c];
  // The ladders of an amplifier and of a boombox turn yellow and red at the top.
  const warm = c === 'rk-amp' || c === 'rk-old' || c === 'rk-box';
  g.clearRect(0, 0, w, h);
  for (let b = 0; b < n; b++) {
    let v = 0;
    if (bins) {
      const lo = Math.floor(Math.pow(200, b / n));
      const hi = Math.max(lo + 1, Math.floor(Math.pow(200, (b + 1) / n)));
      for (let k = lo; k < hi; k++) v = Math.max(v, bins[k]);
    }
    const lit = Math.round((v / 255) * 12);
    R.pk[b] = Math.max(lit, (R.pk[b] || 0) - 0.15);
    for (let s = 0; s < (dim ? 12 : lit); s++) {
      g.fillStyle = s >= lit ? (R.pk[b] > 0 && s === Math.floor(R.pk[b]) ? '#fff' : dim)
        : warm ? (s > 9 ? '#ff3b30' : s > 7 ? '#ffd23a' : c === 'rk-box' ? '#35d04a' : col(hue, 50))
          : c === 'rk-neo' ? col(hue + (11 - s) * 11, 58) : c ? col(hue, c === 'rk-hifi' ? 62 : 50) : col(hue + (b * 150) / n, 58);
      g.fillRect(b * bw + 1, h - (s + 1) * sh + 1, bw - 2, sh - 2);
    }
  }
}
// The spectrum, the levels and the light of the display, at the pace of the screen, only while
// a sound passes through the equalizer and its panel is in sight.
function rest() {
  const u = R.ui;
  R.pk = [];
  if (u.cv) paint(u.cv, null);
  u.m.forEach((m) => { if (m) m.style.cssText = ''; });
  if (u.d) u.d.style.removeProperty('--lv');
}
function frame() {
  if (R.raf) return;
  const bins = new Uint8Array(256);
  const wave = new Uint8Array(256);
  const loop = () => {
    R.raf = 0;
    const u = R.ui;
    if (!u.cv || !live()) {
      rest();
      return;
    }
    R.raf = requestAnimationFrame(loop);
    R.an.getByteFrequencyData(bins);
    paint(u.cv, bins);
    R.vu.forEach((a, c) => {
      a.getByteTimeDomainData(wave);
      let sum = 0;
      for (let k = 0; k < 256; k++) sum += ((wave[k] - 128) / 128) ** 2;
      const level = Math.max(0, Math.min(1, (10 * Math.log10(sum / 256 + 1e-9) + 42) / 38));
      R.lv[c] += (level - R.lv[c]) * 0.22;
      // A bar of light, or a needle for the looks that have them.
      if (u.m[c]) u.m[c].style.cssText = 'clip-path:inset(0 ' + (100 - R.lv[c] * 100) + '% 0 0)';
      if (u.m[c + 2]) u.m[c + 2].style.cssText = 'transform:rotate(' + (-48 + R.lv[c] * 96) + 'deg)';
    });
    if (u.d) u.d.style.setProperty('--lv', ((R.lv[0] + R.lv[1]) / 2).toFixed(2));
  };
  loop();
}

// A component that follows the radio and the player: drawn again when they tell. time: also
// every second of what the player plays.
function useRadio(ctx, time) {
  const [, set] = ctx.useState(0);
  ctx.useEffect(() => {
    const fn = () => set((n) => n + 1);
    R.subs.add(fn);
    if (time) P.subs.add(fn);
    return () => {
      R.subs.delete(fn);
      P.subs.delete(fn);
    };
  }, []);
  return R;
}

// ---------------------------------------------------------------- the player of the network

function pBind(el) {
  const mine = () => el === P.el;
  el.addEventListener('playing', () => {
    if (!mine()) return;
    clearTimeout(P.tm);
    P.state = 'play';
    P.bad = 0;
    tell();
    frame();
  });
  el.addEventListener('waiting', () => {
    if (!mine() || P.state !== 'play') return;
    P.state = 'wait';
    tell();
  });
  el.addEventListener('pause', () => {
    if (!mine() || el.ended || P.state === 'stop') return;
    clearTimeout(P.tm);
    P.state = 'pause';
    keep();
    tell();
  });
  el.addEventListener('timeupdate', () => {
    if (!mine()) return;
    const sec = Math.floor(el.currentTime);
    const d = isFinite(el.duration) ? el.duration : 0;
    if (sec === Math.floor(P.t) && d === P.d) return;
    P.t = el.currentTime;
    P.d = d;
    if (sec % 10 === 0) keep();
    tick();
  });
  el.addEventListener('ended', () => {
    if (mine()) pNext(1, true);
  });
  el.addEventListener('error', () => {
    if (mine() && el.getAttribute('src')) pFail();
  });
  return el;
}
// The two players of the deck, as the radio has its two: the one through the equalizer joins
// the same row of filters.
function deck(cors) {
  if (cors && R.ac && !P.a) {
    P.a = pBind(new Audio());
    P.a.crossOrigin = 'anonymous';
    R.ac.createMediaElementSource(P.a).connect(R.f[0]);
  }
  return cors && P.a ? P.a : P.b || (P.b = pBind(new Audio()));
}
// Only what is long, and not a file of this phone or PC, whose address lasts as the page does;
// near its end there is nothing to start again from.
function keep() {
  const x = P.q[P.i];
  if (!x || X.k || /^blob:/.test(x.u) || (P.d < 600 && !POS[x.u])) return;
  delete POS[x.u];
  if (P.d >= 600 && P.d - P.t > 20) POS[x.u] = Math.floor(P.t);
  Object.keys(POS).slice(0, -40).forEach((k) => delete POS[k]);
  ls('pos', POS);
}
function pBegin(cors, at) {
  const x = P.q[P.i];
  const el = deck(cors);
  const from = at || POS[x.u] || 0;
  P.el = el;
  P.cors = el === P.a;
  el.volume = R.vol;
  el.muted = R.mute;
  el.src = x.u;
  el.defaultPlaybackRate = el.playbackRate = P.rate;
  if (from > 5) el.addEventListener('loadedmetadata', () => { if (el === P.el && P.q[P.i] === x) el.currentTime = from; }, { once: true });
  el.play().catch(() => {});
  clearTimeout(P.tm);
  P.tm = setTimeout(pFail, cors ? 12000 : 25000);
}
function pHalt() {
  clearTimeout(P.tm);
  if (X.k) X.stop();
  X.k = '';
  P.x = null;
  P.el = null;
  quiet(P.a);
  quiet(P.b);
}
function pFail() {
  // An address that does not let the page read its sound still plays, without the equalizer.
  if (P.cors) {
    P.el = null;
    quiet(P.a);
    pBegin(false, P.t);
    return;
  }
  const x = P.q[P.i];
  pHalt();
  P.state = 'err';
  P.err = x && /^http:/.test(x.u) && location.protocol === 'https:' ? 'http' : 'down';
  tell();
  // One that does not play is passed over; three in a row, and the queue stops.
  if (++P.bad < 3 && P.q.length > 1) P.tm = setTimeout(() => pNext(1, true), 1500);
}
// Puts on the i-th of the queue, from at seconds. The radio, if it is on, stops.
function pPlay(i, at) {
  if (R.state !== 'stop') stop();
  if (V.v) V.v.pause();
  pHalt();
  if (!P.q[i]) return;
  Object.assign(P, { i, err: '', state: 'wait', t: at || 0, d: P.q[i].s || 0 });
  if (P.q[i].sc) {
    // A page of SoundCloud: it plays by itself, inside the deck, when its page is there.
    Object.assign(X, { k: 'sc', u: P.q[i].u, f: null, n: 0, toggle: nop, next: nop, seek: nop, vol: nop, stop: nop });
    P.cors = false;
    tell();
    return;
  }
  if (!R.byp) graph();
  if (R.ac && R.ac.state === 'suspended') R.ac.resume();
  pBegin(!R.byp, at);
  session();
  tell();
}
function pStop() {
  if (P.state === 'stop') return;
  keep();
  pHalt();
  P.state = 'stop';
  P.t = 0;
  tell();
}
function pToggle() {
  if (X.k) X.toggle();
  else if (P.el && (P.state === 'play' || P.state === 'wait')) P.el.pause();
  else if (P.el && P.state === 'pause') P.el.play().catch(() => {});
  else pPlay(P.i < 0 ? 0 : P.i);
}
// Before and after in the queue. By itself, at the end of one: the same again, one at random,
// the next; after the last the queue stops, or starts again.
function pNext(d, auto) {
  const n = P.q.length;
  let i = P.i + d;
  if ((X.k && !auto && X.next(d)) || !n) return;
  if (auto) keep();
  if (auto && P.rep === 2) {
    i = P.i;
  } else if (P.shuf && n > 1) {
    do {
      i = Math.floor(Math.random() * n);
    } while (i === P.i);
  } else if (i >= n || i < 0) {
    if (auto && !P.rep) {
      pStop();
      return;
    }
    i = (i + n) % n;
  }
  pPlay(i);
}
function pSeek(t) {
  if (X.k) {
    X.seek(Math.max(0, t));
    return;
  }
  if (!P.el || !P.d) return;
  P.el.currentTime = P.t = Math.max(0, Math.min(P.d - 1, t));
  tick();
}
// A queue, and the one of it to start from.
function pQueue(list, i) {
  P.q = list;
  P.bad = 0;
  pPlay(i);
}

// ---------------------------------------------------------------- the favourites, on the device

const F = { list: null, max: 0 };
async function favLoad(ctx) {
  let all = [];
  let from = 0;
  for (let page = 0; page < 80 && from !== undefined; page++) {
    const r = await ctx.read('favs', { from });
    if (!r.ok || !r.result) break;
    all = all.concat(r.result.favs || []);
    F.max = r.result.max;
    from = r.result.next;
  }
  F.list = all;
  tell();
}
const isFav = (s) => !!s && (F.list || []).some((f) => f.i === s.i);
// A command of the device carries little text: name and address first, then logo and info.
async function favAdd(ctx, s, cat, okText) {
  const r = await ctx.act('fav.set', { id: s.i, name: s.n, url: s.u, cat: cat || '' }, okText);
  if (!r.ok) return false;
  const more = { id: s.i, info: s.t || '' };
  if (s.l && new TextEncoder().encode(s.l).length < 120) more.logo = s.l;
  await ctx.command('fav.set', more);
  return true;
}
async function favToggle(ctx, s, T) {
  if (isFav(s)) await ctx.act('fav.remove', { id: s.i }, T('removed'));
  else await favAdd(ctx, s, '', T('saved'));
  favLoad(ctx);
}

// ---------------------------------------------------------------- the head unit

// The volume, of the radio, of the player and of the television: a knob, or a cursor in the
// looks that have no room or no taste for one.
function Knob({ ctx, T }) {
  const lk = look();
  const v = Math.round(R.vol * lk.v);
  const input = (cls) => ctx.html`<input class=${cls} type="range" min="0" max=${lk.v} step="1" value=${v} aria-label=${T('vol')} title=${T('vol')}
    onInput=${(e) => setVol(Number(e.target.value) / lk.v)} data-rk="vol"/>`;
  return lk.f ? input('rk-fd') : ctx.html`<label class="rk-k" title=${T('vol')} style=${'--v:' + R.vol}><i></i><b>${v}</b>${input('')}</label>`;
}

// The look, and the colour of its lights: one line of names, one of the few colours that suit
// the look in use, the first being its own. A last dot opens a cursor for any other colour.
function Looks({ ctx, T }) {
  const { html, useState } = ctx;
  const r = useRadio(ctx);
  const [any, setAny] = useState(false);
  const h = tint()[0];
  const own = !r.cols[r.skin];
  return html`<div class="rk-lk" data-rk="looks">
    <div class="rk-row">${LOOKS.map((l, i) => html`<button type="button" key=${l.c} class=${'rk-ch' + (r.skin === l.c ? ' on' : '')}
      onClick=${() => setLook(l.c)} data-rk-look=${l.c || '-'}>${T('lk.' + i)}</button>`)}</div>
    <div class="rk-row" data-rk="tints">${look().p.map((c, i) => html`<button type="button" key=${c} style=${'--c:' + c}
        class=${'rk-sw' + ((i ? !own && h === c : own) ? ' on' : '')} title=${T('tint')} aria-label=${T('tint') + ' ' + (i + 1)}
        onClick=${() => (i ? setTint(c, 100) : setTint())} data-rk-tint=${i}></button>`)}
      <button type="button" class=${'rk-sw rk-any' + (any ? ' on' : '')} title=${T('tintHue')} aria-label=${T('tintHue')} onClick=${() => setAny(!any)}
        data-rk="anytint">+</button>
      ${any && html`<input class="rk-hue" type="range" min="0" max="359" value=${h} aria-label=${T('tintHue')}
        onInput=${(e) => setTint(Number(e.target.value), 100)} data-rk="hue"/>`}
    </div>
  </div>`;
}

// The spectrum. One canvas for the page: in the equalizer, or in the head of the look made of it.
function Spectrum({ ctx, big }) {
  const { html, useRef, useEffect } = ctx;
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current;
    const size = () => {
      c.width = c.clientWidth * Math.min(2, window.devicePixelRatio || 1);
      c.height = c.clientHeight * Math.min(2, window.devicePixelRatio || 1);
      frame();
    };
    R.ui.cv = c;
    size();
    const ro = new ResizeObserver(size);
    ro.observe(c);
    return () => {
      ro.disconnect();
      if (R.ui.cv === c) R.ui.cv = null;
    };
  }, []);
  return html`<canvas class=${'rk-cv' + (big ? ' big' : '')} ref=${cv} aria-hidden="true"></canvas>`;
}

// The same pieces in every look, each look with its own arrangement of them and something of
// its own: the dial of a tuner, a cassette, two speakers, a record, a clock, the spectrum.
function Amp({ ctx, T }) {
  const { html, ui, useEffect, useState } = ctx;
  const r = useRadio(ctx);
  const st = r.st;
  const lk = look();
  const c = r.skin;
  const [, beat] = useState(0);
  const [pick, setPick] = useState(false);
  // The minutes left of the timer, and the time of the clock radio, told again now and then.
  useEffect(() => {
    if (!r.sleepAt && c !== 'rk-clk') return undefined;
    const timer = setInterval(() => beat((n) => n + 1), 10000);
    return () => clearInterval(timer);
  }, [r.sleepAt, c]);
  useEffect(() => { frame(); }, []);
  const l = r.list;
  const at = st ? l.findIndex((s) => s.i === st.i) : -1;
  const favs = F.list || [];
  const on = r.state === 'play';
  const idle = r.state === 'stop' || r.state === 'err';
  // The needles have places of their own: when the look changes, the bars that leave do not
  // take them away.
  const meter = (m) => (e) => { R.ui.m[lk.a ? m + 2 : m] = e; };
  const d = (e) => { R.ui.d = e; };
  const btn = (icon, title, fn, cls, text, data, off) => html`<button type="button" class=${'rk-b ' + (cls || '')} title=${title} aria-label=${title}
    onClick=${fn} data-rk=${data} disabled=${off}><${ui.Icon} name=${icon} size=${cls && cls.includes('big') ? 24 : 18} cls=${icon === 'rk-star' ? 'rk-f' : ''}/>${text}</button>`;
  // A lamp of the display: its word always there, lit when it is so.
  const lamp = (text, lit, cls, data) => html`<span class=${'rk-lp' + (lit ? ' on ' + (cls || '') : '')} data-rk=${data}>${text}</span>`;
  const vu = (m) => html`<svg class="rk-vu" viewBox="0 0 60 40" aria-hidden="true"><path d="M8 30A24 24 0 0 1 40 14"/><path class="r" d="M40 14A24 24 0 0 1 52 30"/>
    <text x="30" y="37">${m ? 'R' : 'L'}</text><line ref=${meter(m)} x1="30" y1="36" x2="30" y2="11"/></svg>`;
  const art = st && st.l ? html`<img class="rk-art" src=${st.l} alt="" key=${st.l} onError=${(e) => { e.target.style.visibility = 'hidden'; }}/>`
    : html`<span class="rk-art"><${ui.Icon} name="radio" size=${30}/></span>`;
  const name = html`<div class="rk-n" data-rk="name">${st ? st.n : 'EspWebMedia'}</div>`;
  const sub = html`<div class=${'rk-s' + (r.state === 'err' ? ' err' : '')}>${r.state === 'err' ? T('e.' + r.err) : r.song || (st ? st.t : T('pick'))}</div>`;
  const lamps = html`<div class="rk-st">
    ${lamp(T('st.' + r.state), r.state !== 'stop', r.state === 'wait' ? 'rk-am rk-wait' : 'rk-rd', 'state')}
    ${lamp('EQ', on && !r.byp, r.cors ? 'rk-gn' : 'rk-rd')}
    ${lamp(T('b.scan') + (r.scan === 2 ? ' \u2605' : ''), r.scan, '', 'scanning')}
    ${lamp(T('b.sleep') + (r.sleepAt ? ' ' + Math.max(1, Math.round((r.sleepAt - Date.now()) / 60000)) + "'" : ''), r.sleepAt > 0)}
    ${lamp(T('b.mute'), r.mute, 'rk-rd')}</div>`;
  const lv = lk.a ? html`<div class="rk-vus">${vu(0)}${vu(1)}</div>`
    : html`<div class="rk-lv"><span>L</span><i><b ref=${meter(0)}></b></i><span>R</span><i><b ref=${meter(1)}></b></i></div>`;
  const toggle = () => (idle ? (st ? play(st) : next(1)) : stop());
  const prev = btn('rk-prev', T('prev'), () => next(-1));
  const fwd = btn('rk-next', T('next'), () => next(1));
  const go = idle ? btn('play', T('play'), toggle, 'big', '', 'play') : btn('rk-stop', T('stop'), toggle, 'big' + (r.state === 'wait' ? ' rk-wait' : ''), '', 'stop');
  const tr = html`${prev}${go}${fwd}`;
  const ex = html`${btn('radio', T('scan', { n: r.scanSec }), () => scan(1), r.scan === 1 ? 'lit' : '', T('b.scan'), 'scan')}
    ${btn('rk-star', T('scanFav', { n: r.scanSec }), () => scan(2), r.scan === 2 ? 'lit' : '', T('b.scan'), 'scanfav', !favs.length)}
    ${btn('timer', T('sleep'), setSleep, r.sleep ? 'lit' : '', r.sleep ? r.sleep + "'" : T('b.sleep'), 'sleep')}
    ${btn('rk-star', T('fav'), () => st && favToggle(ctx, st, T), isFav(st) ? 'lit' : '', '', 'fav')}
    ${btn(r.mute ? 'rk-mute' : 'rk-vol', T('mute'), setMute, r.mute ? 'lit' : '')}`;
  const vol = html`<${Knob} ctx=${ctx} T=${T}/>`;
  const keys = html`<div class="rk-c">${tr}${vol}${ex}</div>`;
  // The ten memories: the first favourites. An empty one takes the station on air. On a jukebox
  // they are its selection keys, with a letter and a number.
  const mems = (juke) => html`<div class="rk-pr">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
    const f = favs[i];
    return html`<button type="button" key=${i} class=${'rk-b' + (f && st && f.i === st.i && r.state !== 'stop' ? ' lit' : '')}
      title=${T('mem', { n: i + 1 })} disabled=${!f && (!st || isFav(st))} onClick=${() => (f ? play(f) : favToggle(ctx, st, T))}
      data-rk-mem=${i}><b>${juke ? 'AB'[i > 4 ? 1 : 0] + ((i % 5) + 1) : i + 1}</b><small>${f ? f.n : '+'}</small></button>`;
  })}</div>`;
  // Where the station is in the list in sight, for a dial with an index, and its neighbours.
  const pos = at < 0 || l.length < 2 ? 50 : 4 + (92 * at) / (l.length - 1);
  const dial = html`<div class="rk-dial"><i style=${'left:' + pos + '%'}></i>${[88, 92, 96, 100, 104, 108].map((n) => html`<span key=${n}>${n}</span>`)}</div>`;
  const near = (k) => html`<small onClick=${() => next(k)}>${at >= 0 && l.length > 2 ? l[(at + k + l.length) % l.length].n : ''}</small>`;
  const reels = html`<div class=${'rk-win' + (on ? ' on' : '')}><i></i><b></b><i></i></div>`;
  const now = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const body = {
    'rk-neo': () => html`<div class="rk-d" ref=${d}>${name}${sub}${lamps}${lv}</div>${keys}${mems()}`,
    'rk-hifi': () => html`<div class="rk-d" ref=${d}>${dial}<div style="min-width:0">${name}${sub}${lamps}</div>${lv}</div>${keys}${mems()}`,
    'rk-old': () => html`<div class="rk-d" ref=${d}>${dial}<div class="rk-nb">${near(-1)}${name}${near(1)}<span class="rk-eye"></span></div>${sub}${lamps}</div>
      <div class="rk-c">${vol}<div class="rk-mid">${go}${ex}</div>
        <div class="rk-k rk-tn" style=${'--v:' + pos / 100} title=${T('tune')}><i></i><b>${T('b.tune')}</b>
          <button type="button" aria-label=${T('prev')} onClick=${() => next(-1)} data-rk="tune-"></button>
          <button type="button" aria-label=${T('next')} onClick=${() => next(1)} data-rk="tune+"></button></div></div>${mems()}`,
    'rk-box': () => html`<div class="rk-bb" ref=${d}><div class="rk-spk"><i></i></div>
        <div style="min-width:0"><div class="rk-d">${name}${sub}${lamps}${lv}</div>${reels}</div><div class="rk-spk"><i></i></div></div>
      <div class="rk-c rk-pn">${tr}${ex}</div><div class="rk-c">${vol}</div>${mems()}`,
    'rk-min': () => html`<div class="rk-app" ref=${d}>${art}${name}${sub}${lamps}<div class="rk-c">${tr}</div>${vol}<div class="rk-c">${ex}</div></div>${mems()}`,
    'rk-juke': () => html`<div class=${'rk-arch' + (on ? ' on' : '')} ref=${d}>
        <div class=${'rk-tt' + (on ? ' on' : '')}><div class="rk-ds"><i style=${st && st.l ? 'background-image:url("' + st.l.replace(/["\\]/g, '') + '")' : ''}></i></div></div>
        <div class="rk-card">${name}${sub}</div>${lamps}</div>${mems(1)}${keys}`,
    'rk-clk': () => html`<button type="button" class=${'rk-b rk-snz' + (idle ? '' : ' lit')} title=${T(idle ? 'play' : 'stop')} onClick=${toggle}
        data-rk=${idle ? 'play' : 'stop'}>${T('st.' + r.state)}</button>
      <div class="rk-d" ref=${d}><div class="rk-t">${two(now.getHours())}<b>:</b>${two(now.getMinutes())}</div>
        <div style="min-width:0">${name}${sub}${lamps}</div>${lv}</div>
      <div class="rk-c">${prev}${fwd}${vol}${ex}</div>${mems()}`,
    'rk-wlk': () => html`<div class="rk-tape" ref=${d}><div class="rk-lbl">${name}${sub}</div>${reels}${lamps}</div>${keys}${mems()}`,
    'rk-viz': () => html`<div class="rk-vz" ref=${d}><${Spectrum} ctx=${ctx} big=${1}/><div>${name}${sub}${lamps}</div></div>${keys}${mems()}`,
  }[c];
  return html`<div class="rk-p" data-rk="amp">
    <div class="rk-h"><span class="rk-logo">Esp<b>WebMedia</b></span><span class="rk-tag rk-sub">${T('tag')}</span>
      <span class="rk-sp rk-tag">${r.zap}${at >= 0 ? ' ' + (at + 1) + '/' + l.length : ''}</span>
      ${btn('layout-grid', T('look'), () => setPick(!pick), 'sm' + (pick ? ' lit' : ''), '', 'look')}</div>
    ${pick && html`<${Looks} ctx=${ctx} T=${T}/>`}
    <div class="rk-bd" key=${c}>
      ${body ? body() : html`<div class="rk-d" ref=${d}>${art}<div style="min-width:0">${name}${sub}${lamps}</div>${lv}</div>${keys}${mems()}`}
    </div>
  </div>`;
}

// The equalizer; cv: with the spectrum, where the look does not have it in its head.
function Eq({ ctx, T, cv }) {
  const { html } = ctx;
  const r = useRadio(ctx);
  // Lit while the sound passes through it; off, and said, for a sound that does not allow it.
  const on = live();
  const no = !on && (r.state === 'play' || P.state === 'play');
  return html`<div class="rk-p" data-rk="eq">
    <div class="rk-h"><span class=${'rk-led' + (on ? ' on rk-gn' : no ? ' on rk-rd' : '')}></span><span class="rk-tag">${T('eq')}</span>
      <span class="rk-chips rk-sp">
        ${Object.keys(PRESETS).map((p) => html`<button type="button" key=${p} class=${'rk-ch' + (r.pre === p ? ' on' : '')}
          onClick=${() => setEq(PRESETS[p].slice(), p)} data-rk-pre=${p}>${T('p.' + p)}</button>`)}
        <button type="button" class=${'rk-ch' + (r.byp ? '' : ' on')} title=${T('byp')} data-rk="byp" onClick=${setByp}>EQ</button>
      </span></div>
    <div class=${no || r.byp ? 'rk-off' : ''}>
      ${cv && html`<${Spectrum} ctx=${ctx}/>`}
      <div class="rk-eqs">${FREQ.map((hz, i) => html`<label key=${hz}><input type="range" min="-12" max="12" step="1" value=${r.eq[i]}
        aria-label=${hz + ' Hz'} onInput=${(e) => { const g = r.eq.slice(); g[i] = Number(e.target.value); setEq(g, ''); }}/>
        <small>${hz < 1000 ? hz : hz / 1000 + 'k'}</small></label>`)}</div>
    </div>
    ${(no || r.byp) && html`<p class="rk-note">${T(r.byp ? 'eqByp' : 'eqNo')}</p>`}
  </div>`;
}

// ---------------------------------------------------------------- the stations

// A question with one or two answers, in a window of the console.
function Ask({ ctx, title, fields, onClose, onDone }) {
  const { html, ui, t, useState } = ctx;
  const [v, setV] = useState(fields.map((f) => f.value || ''));
  const done = () => { if (v[0].trim()) onDone(v.map((x) => x.trim())); };
  return html`<${ui.Modal} title=${title} icon="radio" onClose=${onClose}>
    <div class=${dress().class} style=${dress().style + ';border:0;box-shadow:none;background:none;padding:0'}>
      ${fields.map((f, i) => html`<input key=${i} class="rk-in" style="flex:none;width:100%" value=${v[i]} placeholder=${f.label} aria-label=${f.label}
        maxLength=${f.max} onInput=${(e) => setV(v.map((x, k) => (k === i ? e.target.value : x)))}
        onKeyDown=${(e) => { if (e.key === 'Enter') done(); }}/>`)}
      <${ui.Btn} kind="primary" icon="check" onClick=${done}>${t('btn.save')}<//>
    </div>
  <//>`;
}

function Stations({ ctx, T, doc }) {
  const { html, ui, useState, useEffect, useRef } = ctx;
  const r = useRadio(ctx);
  const geo = ctx.useSysDoc('sys.geo', 0) || {};
  const [mode, setMode] = useState('st');
  const [src, setSrc] = useState('all');
  const [q, setQ] = useState({ text: '', genre: '', country: null, order: 'clickcount' });
  const [rows, setRows] = useState(null);
  const [more, setMore] = useState(false);
  const [note, setNote] = useState('');
  const [dead, setDead] = useState({});
  const [open, setOpen] = useState('');
  const [flt, setFlt] = useState('');
  const [tags, setTags] = useState([]);
  const [cat, setCat] = useState('');
  const [ask, setAsk] = useState(null);
  const run = useRef(0);
  const last = useRef(null);
  // The country the search starts from: the one of the settings, else the one of the browser.
  const home = (doc.country || (navigator.language || '').split('-')[1] || '').toUpperCase();
  const country = q.country === null ? home : q.country;
  const name = (id) => (id === 'all' ? T('all') : SRC[id].name || T('reserve'));
  const landName = (k) => ((lands || []).find((l) => l.k === k) || { n: k }).n;
  // The directories with stations of every country: the others have one country only.
  const wide = (id) => id === 'all' || id === 'rb';

  // One question to every directory at once, or to the one chosen; the reserve when the large
  // one is silent: there is always something to listen to. A country written as the text is the
  // country. When the words find nothing as they are, the last one that says something is
  // asked alone. A country with little to give is followed by the rest of the world.
  const find = async (from, ask2, page) => {
    const mine = ++run.current;
    const ids = from !== 'all' ? [from] : ask2.order === 'near' ? ['rb'] : ['rb', 'sf', 'lf'];
    const state = {};
    let full = false;
    const each = async (a) => (await Promise.all(ids.map((id) => SRC[id].find(a).then((l) => {
      state[id] = false;
      full = full || !!l.more;
      return l;
    }, () => {
      state[id] = true;
      return [];
    })))).flat();
    let a = last.current;
    let list;
    let told = '';
    let land = null;
    if (page) {
      a.off += 40;
      list = await each(a);
    } else {
      setNote('');
      setRows(null);
      a = Object.assign({ lat: geo.lat, lon: geo.lon }, ask2, { off: 0, text: ask2.text.trim(), country: wide(from) ? (ask2.country === null ? home : ask2.country) : '' });
      if (a.text && wide(from)) land = (await landList(ctx.lang()).catch(() => [])).find((l) => low(l.n) === low(a.text) || low(l.e) === low(a.text));
      if (land) Object.assign(a, { text: '', country: land.k });
      list = await each(a);
      const word = low(a.text).replace(NOISE, ' ').trim().split(/\s+/).pop();
      if (!list.length && word && word !== low(a.text)) {
        a.text = word;
        list = await each(a);
      }
      if (list.length < 12 && a.country && (a.text || a.genre) && a.order !== 'near') {
        told = T('wide', { name: landName(a.country) });
        a.country = '';
        full = false;
        list = list.concat(await each(a));
      }
      if (from === 'all' && state.rb) {
        // Without the directory of every country the others say all they have, whatever the
        // country, and the reserve follows: the whole of it when nothing else is there.
        told = T('rbDown');
        a.country = '';
        list = (await each(a)).concat(await SRC.rs.find(a));
        if (!list.length) list = await SRC.rs.find({});
      } else if (state[from]) {
        told = T('srcDown', { name: name(from) });
      }
      last.current = a;
    }
    if (mine !== run.current) return;
    if (land) setQ((x) => Object.assign({}, x, { text: '', country: land.k }));
    setDead((d) => Object.assign({}, d, state));
    setSrc(from);
    setMore(full);
    setNote(told);
    setRows((old) => {
      const seen = new Set();
      return (page && old ? old.concat(list) : list).filter((s) => !seen.has(s.u) && seen.add(s.u));
    });
  };
  const go = (change, from) => {
    const nq = Object.assign({}, q, change);
    setQ(nq);
    setOpen('');
    find(from || src, nq);
  };
  useEffect(() => {
    favLoad(ctx);
    find('all', q);
    landList(ctx.lang()).then(tell, () => {});
  }, []);
  useEffect(() => { R.scanSec = doc.scanSec || 8; }, [doc.scanSec]);

  // Genres and countries are very many: a text that filters them, the first ones as keys. The
  // genres written here first, then the ones Radio Browser has with those letters.
  const f = low(flt).trim();
  useEffect(() => {
    if (open !== 'g' || f.length < 2) return undefined;
    let on = true;
    const timer = setTimeout(() => rb('tags/' + encodeURIComponent(f) + '?order=stationcount&reverse=true&limit=30&hidebroken=true')
      .then((l) => on && setTags(l.map((x) => x.name)), () => {}), 350);
    return () => {
      on = false;
      clearTimeout(timer);
    };
  }, [open, f]);
  const opts = (open === 'g' ? [...new Set(GENRES.concat(tags))].filter((g) => g.includes(f)).map((g) => [g, g])
    : (lands || []).filter((l) => low(l.n + ' ' + l.e).includes(f)).map((l) => [l.k, flag(l.k) + ' ' + l.n])).slice(0, 40);
  const choose = (v) => {
    setFlt('');
    go(open === 'g' ? { genre: v } : { country: v });
  };

  // The categories: the ones of the settings in their order, then the ones only the favourites have.
  const favs = F.list || [];
  const cats = [...new Set((doc.cats || '').split(',').map((x) => x.trim()).filter(Boolean).concat(favs.map((x) => x.c).filter(Boolean)))];
  const saveCats = (list) => ctx.command('config.set', { cats: list.join(',') });
  const shown = mode === 'st' ? rows || [] : mode === 'rec' ? ls('rec') || [] : favs.filter((x) => !cat || (cat === '-' ? !x.c : x.c === cat));
  // Before and after follow the list in sight.
  useEffect(() => {
    R.list = shown;
    R.zap = mode === 'st' ? name(src) : mode === 'rec' ? T('m.rec') : T('m.fav') + (cat && cat !== '-' ? ' · ' + cat : '');
    tell();
  }, [mode, src, cat, rows, F.list]);

  const setFavCat = async (s, to) => {
    if (to === '+') {
      setAsk({ title: T('newCat'), fields: [{ label: T('catName'), max: 19 }], done: async ([n]) => {
        const c = cut(n.replace(/,/g, ' '), 19);
        await saveCats(cats.includes(c) ? cats : cats.concat(c));
        if (s) await ctx.command('fav.set', { id: s.i, cat: c });
        favLoad(ctx);
      } });
      return;
    }
    await ctx.command('fav.set', { id: s.i, cat: to });
    favLoad(ctx);
  };
  const renameCat = () => setAsk({ title: T('renameCat'), fields: [{ label: T('catName'), max: 19, value: cat }], done: async ([n]) => {
    const c = cut(n.replace(/,/g, ' '), 19);
    await ctx.command('cat.rename', { from: cat, to: c });
    await saveCats(cats.map((x) => (x === cat ? c : x)));
    setCat(c);
    favLoad(ctx);
  } });
  const dropCat = async () => {
    if (!(await ctx.confirm(T('dropCat') + ': ' + cat + '?'))) return;
    await ctx.command('cat.rename', { from: cat, to: '' });
    await saveCats(cats.filter((x) => x !== cat));
    setCat('');
    favLoad(ctx);
  };
  const custom = () => setAsk({ title: T('custom'), fields: [{ label: T('customName'), max: 43 }, { label: T('customUrl'), max: 159 }],
    done: async ([n, u]) => {
      if (await favAdd(ctx, station({ i: 'u' + hid(u), n, u }), cat !== '-' ? cat : '', T('saved'))) favLoad(ctx);
    } });
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ espradio: 1, cats, favs }, null, 1)], { type: 'application/json' }));
    a.download = 'espwebmedia.json';
    a.click();
  };
  const load = async (e) => {
    try {
      const data = JSON.parse(await e.target.files[0].text());
      let n = 0;
      for (const x of data.favs || []) {
        if (x && x.i && x.n && x.u && !isFav(x) && await favAdd(ctx, x, x.c)) n++;
      }
      await saveCats([...new Set(cats.concat(data.cats || []))]);
      ctx.toast(T('imported', { n }));
    } catch (x) {
      ctx.toast(T('badFile'));
    }
    e.target.value = '';
    favLoad(ctx);
  };

  const row = (s) => {
    const now = r.st && r.st.i === s.i && r.state !== 'stop';
    const tap = () => (now ? stop() : play(s));
    return html`<div class=${'rk-r' + (now ? ' now' : '')} key=${s.i} role="listitem" tabindex="0" onClick=${tap}
        onKeyDown=${(e) => { if (e.key === 'Enter') tap(); }} data-rk-st=${s.i}>
      ${s.l ? html`<img src=${s.l} alt="" loading="lazy" onError=${(e) => { e.target.style.visibility = 'hidden'; }}/>`
        : html`<span class="ph"><${ui.Icon} name="radio" size=${20}/></span>`}
      <div class="rk-rn">${now && r.state === 'play' && html`<span class="rk-bars"><i></i><i></i><i></i></span>`}${s.n}</div>
      <div class="rk-ra" onClick=${(e) => e.stopPropagation()} onKeyDown=${(e) => e.stopPropagation()}>
        ${mode === 'fav' && html`<select value=${s.c || ''} aria-label=${T('cat')} onChange=${(e) => setFavCat(s, e.target.value)}>
          <option value="">${T('noCat')}</option>
          ${cats.map((c) => html`<option key=${c} value=${c}>${c}</option>`)}
          <option value="+">${T('newCat')}…</option></select>`}
        ${s.h && html`<a class="rk-b sm" href=${s.h} target="_blank" rel="noopener" title=${T('site')} aria-label=${T('site')}><${ui.Icon} name="globe" size=${16}/></a>`}
        <button type="button" class=${'rk-b sm' + (isFav(s) ? ' lit' : '')} title=${T('fav')} aria-label=${T('fav')}
          onClick=${() => favToggle(ctx, s, T)} data-rk-fav=${s.i}><${ui.Icon} name="rk-star" size=${16} cls="rk-f"/></button>
      </div>
      <div class="rk-rs">${s.t}</div>
    </div>`;
  };
  const chip = (on, text, fn, data, led) => html`<button type="button" class=${'rk-ch' + (on ? ' on' : '')} onClick=${fn} data-rk-chip=${data}>
    ${led}${text}</button>`;
  // A key that opens the choice of a genre or of a country, and says the one chosen.
  const key = (id, on, text) => chip(on, html`${text}<${ui.Icon} name="chevron-down" size=${12}/>`, () => { setOpen(open === id ? '' : id); setFlt(''); }, id);
  return html`<div class="rk-p" data-rk="list">
    <div class="rk-h rk-chips">
      ${chip(mode === 'st', T('m.st'), () => setMode('st'), 'st')}
      ${chip(mode === 'fav', T('m.fav') + ' ' + favs.length, () => setMode('fav'), 'fav')}
      ${chip(mode === 'rec', T('m.rec'), () => setMode('rec'), 'rec')}
    </div>
    ${mode === 'st' && html`<div class="rk-chips">
      ${['all'].concat(ORDER).map((id) => chip(src === id, name(id), () => { setOpen(''); find(id, q); }, id,
        id !== 'all' && html`<span class=${'rk-led' + (dead[id] ? ' on rk-rd' : dead[id] === false ? ' on rk-gn' : '')}></span>`))}
    </div>
    <form class="rk-bar" onSubmit=${(e) => { e.preventDefault(); go({}); }}>
      <input class="rk-in" value=${q.text} placeholder=${T('text')} aria-label=${T('text')} enterkeyhint="search"
        onInput=${(e) => setQ(Object.assign({}, q, { text: e.target.value }))} data-rk="text"/>
      <button class="rk-b" title=${T('search')} aria-label=${T('search')} data-rk="find"><${ui.Icon} name="search" size=${18}/></button>
    </form>
    <div class="rk-chips">
      ${key('g', q.genre, T('genre') + ': ' + (q.genre || T('any')))}
      ${wide(src) && key('c', country, country ? flag(country) + ' ' + landName(country) : T('world'))}
      ${wide(src) && html`<select value=${q.order} onChange=${(e) => go({ order: e.target.value })} aria-label=${T('order')} data-rk="order">
        ${['clickcount', 'votes', 'clicktrend', 'name', 'near'].map((o) => html`<option key=${o} value=${o}>${T('o.' + o)}</option>`)}</select>`}
    </div>
    ${open && html`<div class="rk-pk" data-rk="pick">
      <input class="rk-in" value=${flt} placeholder=${T('f' + open)} aria-label=${T('f' + open)} onInput=${(e) => setFlt(e.target.value)}
        onFocus=${(e) => e.target.parentNode.scrollIntoView({ block: 'start', behavior: 'smooth' })} data-rk="flt"
        onKeyDown=${(e) => { if (e.key === 'Enter' && (opts[0] || (open === 'g' && f))) choose(opts[0] ? opts[0][0] : f); }}/>
      <div class="rk-chips">
        ${chip(!(open === 'g' ? q.genre : country), T(open === 'g' ? 'any' : 'world'), () => choose(''), '')}
        ${opts.map(([v, text]) => html`<button type="button" key=${v} class=${'rk-ch' + ((open === 'g' ? q.genre : country) === v ? ' on' : '')}
          onClick=${() => choose(v)} data-rk-opt=${v}>${text}</button>`)}
      </div>
    </div>`}`}
    ${mode === 'fav' && html`<div class="rk-chips">
      ${chip(!cat, T('allFavs') + ' ' + favs.length, () => setCat(''), 'all')}
      ${cats.map((c) => chip(cat === c, c + ' ' + favs.filter((x) => x.c === c).length, () => setCat(c), c))}
      ${favs.some((x) => !x.c) && cats.length > 0 && chip(cat === '-', T('noCat'), () => setCat('-'), '-')}
      <span class="rk-sp rk-chips">
        ${cat && cat !== '-' && html`<button type="button" class="rk-b sm" title=${T('renameCat')} aria-label=${T('renameCat')} onClick=${renameCat}><${ui.Icon} name="pencil" size=${15}/></button>
          <button type="button" class="rk-b sm" title=${T('dropCat')} aria-label=${T('dropCat')} onClick=${dropCat}><${ui.Icon} name="trash-2" size=${15}/></button>`}
        <button type="button" class="rk-b sm" onClick=${() => setFavCat(null, '+')} title=${T('newCat')} aria-label=${T('newCat')} data-rk="newcat"><${ui.Icon} name="plus" size=${15}/></button>
        <button type="button" class="rk-b sm" onClick=${custom} title=${T('custom')} aria-label=${T('custom')} data-rk="custom"><${ui.Icon} name="link" size=${15}/></button>
        <button type="button" class="rk-b sm" onClick=${save} title=${T('export')} aria-label=${T('export')}><${ui.Icon} name="download" size=${15}/></button>
        <label class="rk-b sm" title=${T('import')}><${ui.Icon} name="upload" size=${15}/><input type="file" accept=".json,application/json" hidden onChange=${load} aria-label=${T('import')}/></label>
      </span>
    </div>`}
    ${mode === 'st' && note && html`<p class="rk-note">${note}</p>`}
    ${mode === 'st' && q.order === 'near' && wide(src) && typeof geo.lat !== 'number' && html`<p class="rk-note">${T('noPlace')}</p>`}
    <div class="rk-l" role="list">
      ${mode === 'st' && rows === null ? html`<div class="rk-e">${T('loading')}</div>`
        : shown.length ? shown.map(row) : html`<div class="rk-e">${T(mode === 'st' ? 'none' : mode === 'fav' ? 'noFavs' : 'noRec')}</div>`}
    </div>
    ${mode === 'st' && more && html`<div class="rk-c"><button type="button" class="rk-b" onClick=${() => find(src, q, 1)} data-rk="more">${T('more')}</button></div>`}
    ${mode === 'fav' && html`<p class="rk-note">${T('count', { n: favs.length, max: F.max || doc.max || 0 })}</p>`}
    ${ask && html`<${Ask} ctx=${ctx} title=${ask.title} fields=${ask.fields} onClose=${() => setAsk(null)}
      onDone=${(v) => { setAsk(null); ask.done(v); }}/>`}
  </div>`;
}

function Radio({ ctx }) {
  const { html, t } = ctx;
  const T = (key, args) => t('mod.espwebmedia.' + key, args);
  const doc = ctx.useDoc() || {};
  const r = useRadio(ctx);
  return html`<style>${STYLE}</style><div ...${dress()}>
    <${Amp} ctx=${ctx} T=${T}/>
    <${Eq} ctx=${ctx} T=${T} cv=${r.skin !== 'rk-viz'}/>
    <${Stations} ctx=${ctx} T=${T} doc=${doc}/>
    <p class="rk-note" style="margin:0 4px">${T('help', { n: doc.scanSec || 8 })}</p>
  </div>`;
}

// ---------------------------------------------------------------- what is not of this page

// A script of somebody else, taken from the Internet the first time it is needed and not before:
// what tells SoundCloud what to do, and the two players for the streams a browser does not play
// by itself. The players are asked with their fingerprint: another file is not run.
const LIBS = {};
const lib = (name, url, sri) => LIBS[name] || (LIBS[name] = new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = url;
  if (sri) Object.assign(s, { integrity: sri, crossOrigin: 'anonymous' });
  s.onload = () => ok(window[name]);
  s.onerror = () => {
    LIBS[name] = null;
    no();
  };
  document.head.appendChild(s);
}));
// The whole hls.js, not the light one: the light one has no ear for the channels that send the
// sound apart from the pictures, and those are many.
const HLSJS = ['Hls', 'https://cdn.jsdelivr.net/npm/hls.js@1.5.17/dist/hls.min.js', 'sha384-9v3HcdYrO3D+OPDTjZ40RXocgE4GtXVCd3/mCS62JsM93JXgI1afJVuwjFvsu6ni'];
const TSJS = ['mpegts', 'https://cdn.jsdelivr.net/npm/mpegts.js@1.7.3/dist/mpegts.js', 'sha384-gWBszQzp4KdKY3PNUrFbTuvAcChcUSMKpSrt/OjDS3qe16Ef4OZSfP5E/+KcPueP'];

// SoundCloud plays in a page of its own inside the deck: its script tells it what the keys say,
// and tells the deck what it plays. frame: that page, once it is there.
function scStart(frame) {
  lib('SC', 'https://w.soundcloud.com/player/api.js').then((SC) => {
    const w = SC.Widget(frame);
    const E = SC.Widget.Events;
    w.bind(E.READY, () => {
      w.setVolume(R.mute ? 0 : R.vol * 100);
      w.getSounds((all) => { X.n = all.length; });
      w.play();
    });
    w.bind(E.PLAY, () => {
      P.state = 'play';
      w.getCurrentSound((s) => {
        if (!s || X.k !== 'sc') return;
        P.x = { t: s.title, n: s.user && s.user.username, l: s.artwork_url };
        P.d = s.duration / 1000;
        tell();
      });
      tell();
    });
    w.bind(E.PAUSE, () => {
      P.state = 'pause';
      tell();
    });
    w.bind(E.PLAY_PROGRESS, (e) => {
      const sec = e.currentPosition / 1000;
      if (Math.floor(sec) === Math.floor(P.t)) return;
      P.t = sec;
      tick();
    });
    // A set goes on by itself; after one track alone, the next of the queue.
    w.bind(E.FINISH, () => { if (X.n < 2) pNext(1, true); });
    w.bind(E.ERROR, () => {
      P.state = 'err';
      P.err = 'down';
      tell();
    });
    Object.assign(X, { toggle: () => w.toggle(), next: (d) => X.n > 1 && (d > 0 ? w.next() : w.prev(), true), seek: (sec) => w.seekTo(sec * 1000),
      vol: (v) => w.setVolume(v * 100), stop: () => w.pause() });
  }, () => {
    P.state = 'err';
    P.err = 'down';
    tell();
  });
}

// Spotify: the page is a remote control of the Spotify of the owner, which plays on a phone, a PC,
// a speaker. The device keeps the login and gives a pass that lasts an hour.
const SP = { pass: '', until: 0, dev: '', rows: null };
async function sp(ctx, method, path, body) {
  if (Date.now() > SP.until) {
    // Asked twice when the device has to ask Spotify for a new one: the second finds it.
    let r = await ctx.read('spot.token', {});
    if (r.ok && !r.result.token) r = await ctx.read('spot.token', {});
    if (!r.ok || !r.result.token) throw new Error(r.status);
    SP.pass = r.result.token;
    SP.until = Date.now() + (r.result.sec - 60) * 1000;
  }
  const r = await fetch('https://api.spotify.com/v1/' + path, { method, headers: { Authorization: 'Bearer ' + SP.pass }, body: body && JSON.stringify(body) });
  if (r.status === 401) SP.until = 0;
  if (r.status === 403) {
    // Spotify says why in plain words: the owner of the app has no Premium, or the account that
    // logged in is not among the users of the app. The page says the same, not a failed reading.
    const why = await r.text().catch(() => '');
    throw new Error(/premium/i.test(why) ? 'spprem' : /not (be )?registered/i.test(why) ? 'spuser' : r.status);
  }
  if (!r.ok) throw new Error(r.status);
  return r.status === 200 ? r.json().catch(() => null) : null;
}
// What Spotify is playing, and where: on the deck when nothing of this page plays on it.
async function spLook(ctx) {
  const s = await sp(ctx, 'GET', 'me/player').catch(() => null);
  if (P.state !== 'stop' && X.k !== 'sp') return;
  if (!s || !s.item) {
    if (X.k === 'sp') pStop();
    return;
  }
  const say = (path, method) => sp(ctx, method || 'PUT', 'me/player/' + path).then(() => setTimeout(() => spLook(ctx), 600), () => {});
  SP.dev = s.device.id;
  Object.assign(X, { k: 'sp', toggle: () => say(P.state === 'play' ? 'pause' : 'play'), next: (d) => (say(d > 0 ? 'next' : 'previous', 'POST'), true),
    seek: (sec) => say('seek?position_ms=' + Math.round(sec * 1000)), stop: () => { if (P.state === 'play') say('pause'); },
    vol: (v) => {
      clearTimeout(SP.tv);
      SP.tv = setTimeout(() => say('volume?volume_percent=' + Math.round(v * 100)), 400);
    } });
  P.x = { t: s.item.name, n: (s.item.artists || []).map((a) => a.name).join(', ') + ' \u00B7 ' + s.device.name, l: ((s.item.album || {}).images || [{}])[0].url };
  Object.assign(P, { t: s.progress_ms / 1000, d: s.item.duration_ms / 1000, state: s.is_playing ? 'play' : 'pause', cors: false, err: '' });
  tell();
}
// Something of Spotify, started on one of its devices: what plays in this page stops.
async function spPlay(ctx, e) {
  if (R.state !== 'stop') stop();
  if (P.state !== 'stop' && X.k !== 'sp') pStop();
  const to = e.k === 'sd' ? e.i : SP.dev;
  await (e.k === 'sd' ? sp(ctx, 'PUT', 'me/player', { device_ids: [to], play: true })
    : sp(ctx, 'PUT', 'me/player/play' + (to ? '?device_id=' + to : ''), e.k === 'st' ? { uris: [e.u] } : { context_uri: e.u })).catch((x) => {
    N.err = x.message === '404' ? 'spdev' : spWhy(x.message) || 'io';
  });
  X.k = 'sp';
  setTimeout(() => spLook(ctx), 900);
}
async function spRows(ctx, word) {
  N.busy = true;
  N.err = '';
  tell();
  const pic = (x) => ((x.images || (x.album || {}).images || [])[0] || {}).url;
  try {
    if (word) {
      const s = await sp(ctx, 'GET', 'search?limit=10&type=track,playlist&q=' + encodeURIComponent(word));
      SP.rows = s.tracks.items.filter(Boolean).map((x) => ({ k: 'st', t: x.name, u: x.uri, n: x.artists.map((a) => a.name).join(', '), l: pic(x), s: x.duration_ms / 1000 }))
        .concat(s.playlists.items.filter(Boolean).map((x) => ({ k: 'sl', t: x.name, u: x.uri, n: (x.owner || {}).display_name, l: pic(x) })));
    } else {
      const [d, p] = await Promise.all([sp(ctx, 'GET', 'me/player/devices'), sp(ctx, 'GET', 'me/playlists?limit=30')]);
      SP.rows = d.devices.map((x) => ({ k: 'sd', t: x.name, i: x.id, u: x.id, n: x.type + (x.is_active ? ' \u00B7 \u25B6' : '') }))
        .concat(p.items.filter(Boolean).map((x) => ({ k: 'sl', t: x.name, u: x.uri, n: (x.owner || {}).display_name, l: pic(x) })));
    }
  } catch (x) {
    N.err = x.message === 'denied' ? 'spout' : spWhy(x.message) || 'io';
  }
  N.busy = false;
  tell();
}
// A refusal of Spotify the page can name, or nothing.
function spWhy(m) {
  return m === 'spprem' || m === 'spuser' ? m : '';
}

// ---------------------------------------------------------------- the player: its deck

// A record that turns while something plays, with the arm on it; the cover, when there is one,
// is its label. The time, where one is, and the keys of a player.
function Deck({ ctx, T }) {
  const { html, ui, useState } = ctx;
  const r = useRadio(ctx, true);
  const [pick, setPick] = useState(false);
  const x = P.x || P.q[P.i];
  const on = P.state === 'play';
  const btn = (icon, title, fn, cls, text, data, off) => html`<button type="button" class=${'rk-b ' + (cls || '')} title=${title} aria-label=${title}
    onClick=${fn} data-rk=${data} disabled=${off}>${icon && html`<${ui.Icon} name=${icon} size=${cls && cls.includes('big') ? 24 : 18}/>`}${text}</button>`;
  const lamp = (text, lit, cls, data) => html`<span class=${'rk-lp' + (lit ? ' on ' + (cls || '') : '')} data-rk=${data}>${text}</span>`;
  return html`<div class="rk-p" data-rk="deck">
    <div class="rk-h"><span class="rk-logo">Esp<b>WebMedia</b></span><span class="rk-tag rk-sub">${T('ptag')}</span>
      <span class="rk-sp rk-tag">${X.k === 'sp' ? 'Spotify' : X.k ? 'SoundCloud' : x ? (P.i + 1) + '/' + P.q.length : ''}</span>
      ${btn('layout-grid', T('look'), () => setPick(!pick), 'sm' + (pick ? ' lit' : ''), '', 'look')}</div>
    ${pick && html`<${Looks} ctx=${ctx} T=${T}/>`}
    <div class="rk-d" style="grid-template-columns:auto minmax(0,1fr)" ref=${(e) => { R.ui.d = e; }}>
      <div class=${'rk-tt' + (on ? ' on' : '')} aria-hidden="true" data-rk="disc"><div class="rk-ds">
        <i style=${x && x.l ? 'background-image:url("' + x.l.replace(/["\\]/g, '') + '")' : ''}></i></div><div class="rk-arm"></div></div>
      <div style="min-width:0">
        <div class="rk-n" data-rk="ptitle">${x ? x.t : T('ppick')}</div>
        <div class=${'rk-s' + (P.state === 'err' ? ' err' : '')}>${P.state === 'err' ? T('e.p' + P.err) : x ? x.n || '' : T('ppick2')}</div>
        <div class="rk-st">
          ${lamp(T('ps.' + P.state), P.state !== 'stop', on ? 'rk-rd' : P.state === 'err' ? 'rk-rd' : 'rk-am' + (P.state === 'wait' ? ' rk-wait' : ''), 'pstate')}
          ${lamp('EQ', on && !r.byp && !X.k, P.cors ? 'rk-gn' : 'rk-rd')}
          ${lamp(T('b.shuf'), P.shuf)}
          ${lamp(T('b.rep') + (P.rep === 2 ? ' 1' : ''), P.rep > 0)}
          ${lamp(P.rate + '\u00D7', P.rate !== 1, 'rk-am')}
        </div>
      </div>
      <div class="rk-tm"><span>${clock(P.t)}</span>
        <input type="range" min="0" max=${Math.max(1, Math.floor(P.d))} value=${Math.floor(P.t)} disabled=${!P.d || P.state === 'stop'}
          aria-label=${T('seek')} onInput=${(e) => pSeek(Number(e.target.value))} data-rk="seek"/>
        <span>${P.d ? clock(P.d) : '--:--'}</span></div>
    </div>
    ${X.k === 'sc' && html`<iframe class="rk-sc" key=${X.u} title="SoundCloud" allow="autoplay" ref=${(e) => { if (e && e !== X.f) scStart(X.f = e); }}
      src=${'https://w.soundcloud.com/player/?show_comments=false&hide_related=true&visual=false&url=' + encodeURIComponent(X.u)}></iframe>`}
    <div class="rk-c">
      ${btn('rk-prev', T('pprev'), () => pNext(-1), '', '', 'pprev', !x)}
      ${btn('', T('back'), () => pSeek(P.t - 15), '', '-15', 'back', !P.d)}
      ${on || P.state === 'wait' ? btn('pause', T('pause'), pToggle, 'big' + (on ? '' : ' rk-wait'), '', 'ppause')
        : btn('play', T('pplay'), pToggle, 'big', '', 'pplay', !x)}
      ${btn('', T('fwd'), () => pSeek(P.t + 30), '', '+30', 'fwd', !P.d)}
      ${btn('rk-next', T('pnext'), () => pNext(1), '', '', 'pnext', !x)}
      <${Knob} ctx=${ctx} T=${T}/>
      ${btn('rk-shuf', T('shuf'), () => { P.shuf = !P.shuf; tell(); }, P.shuf ? 'lit' : '', '', 'shuf', !!X.k)}
      ${btn('rk-rep', T('rep'), () => { P.rep = (P.rep + 1) % 3; tell(); }, P.rep ? 'lit' : '', P.rep === 2 ? '1' : '', 'rep', !!X.k)}
      ${btn('gauge', T('rate'), () => {
        P.rate = RATES[(RATES.indexOf(P.rate) + 1) % RATES.length];
        if (P.el) P.el.defaultPlaybackRate = P.el.playbackRate = P.rate;
        tell();
      }, P.rate !== 1 ? 'lit' : '', P.rate + '\u00D7', 'rate', !!X.k)}
      ${btn('rk-stop', T('pstop'), pStop, '', '', 'pstop', P.state === 'stop')}
      ${btn(r.mute ? 'rk-mute' : 'rk-vol', T('mute'), setMute, r.mute ? 'lit' : '')}
    </div>
  </div>`;
}

// ---------------------------------------------------------------- what there is to listen to, and to watch

// What is in sight, in the player (N) and in the television (TVN). src: the source chosen. path:
// the folders entered, each with what it holds (rows) and where its next page starts (next). The
// entries are the ones the device gives: k kind (d folder, a audio, v video, l playlist, s media
// server, c channel, g group of channels), t name, u address, i id of a folder of a media
// server, n note, l picture, s seconds. gen: who looks went elsewhere, and what was being read
// is not waited for any more. srv and places are of both.
const N = { src: 'srv', srv: null, places: null, path: [], busy: false, err: '', pods: null, word: '', local: [], gen: 0 };
const TVN = { src: 'ch', path: [], busy: false, err: '', word: '', local: [], gen: 0 };
const bytes = (text) => new TextEncoder().encode(text || '').length;
const AUDIO = /\.(mp3|m4a|m4b|aac|ogg|oga|opus|flac|wav|weba)(\?|$)/i;
const VIDEO = /\.(mp4|m4v|webm|mkv|mov|ogv|m3u8|flv|ts)(\?|$)/i;
// What a place is, as an entry: a audio, f a podcast, t a list of television, m something to
// show (h says how: v a film or a stream, i the pictures of a camera, p one picture asked again,
// f a page inside this one), p an address to open.
const PK = { audio: 'a', sc: 'a', feed: 'f', iptv: 't', mjpeg: 'm', photo: 'm', page: 'm', video: 'm' };
const HOW = { mjpeg: 'i', photo: 'p', page: 'f' };
const kept = (p) => ({ k: PK[p.k] || 'p', pk: p.k, t: p.n, u: p.u, n: p.u.replace(/^https?:\/\/([^@/]*@)?/, ''), id: p.i, h: HOW[p.k] || 'v', sc: p.k === 'sc' });

// A search or a reading asked to the device: it ends later, then what it found is asked.
async function ask(ctx, cmd, args) {
  const r = await ctx.read(cmd, args);
  if (!r.ok && r.status !== 'timeout') return { err: r.status };
  const x = await ctx.read('net.result', {});
  return x.ok && x.result.state === 'done' ? x.result : { err: (x.result && x.result.error) || 'io' };
}
async function findServers(ctx, S) {
  if (S.busy) return;
  const gen = ++S.gen;
  S.busy = true;
  S.err = '';
  tell();
  const r = await ask(ctx, 'net.find', {});
  if (gen !== S.gen) return;
  S.busy = false;
  if (r.err) S.err = r.err;
  else N.srv = r.items || [];
  tell();
}
async function placeLoad(ctx) {
  let all = [];
  let from = 0;
  for (let page = 0; page < 40 && from !== undefined; page++) {
    const r = await ctx.read('places', { from });
    if (!r.ok || !r.result) break;
    all = all.concat(r.result.places || []);
    from = r.result.next;
  }
  N.places = all;
  tell();
}
// A list of television, read by the page when its server lets a page read it: the channels with
// their picture and their group.
function m3u(text, base) {
  const out = [];
  let cur = null;
  text.split(/\r?\n/).forEach((line) => {
    const t = line.trim();
    const of = (key) => (new RegExp('\\s' + key + '="([^"]*)"').exec(t) || [])[1] || '';
    if (/^#EXTINF/i.test(t)) {
      // A channel of more groups has them with a semicolon between; of none, some lists say "Undefined".
      cur = { k: 'c', t: t.replace(/^(?:[^",]|"[^"]*")*,/, '').trim(), l: of('tvg-logo') || of('logo'), n: of('group-title').replace(/^undefined$/i, '') };
    } else if (t && t[0] !== '#' && cur) {
      try {
        cur.u = new URL(t, base).href;
        out.push(cur);
      } catch (e) { /* not an address */ }
      cur = null;
    }
  });
  return out;
}
// The folder in sight, or its next page.
async function load(ctx, S, more) {
  const at = S.path[S.path.length - 1];
  if (!at || S.busy) return;
  const gen = ++S.gen;
  S.busy = true;
  S.err = '';
  tell();
  if (at.k === 'iptv' && at.all === undefined) {
    // The page tries first, for four seconds: a list it can read is all here at once, groups and
    // search with no waiting. One it cannot read, as the one of a server of the house, the device reads.
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 4000);
    let bad = '';
    at.all = await fetch(at.u, { signal: stop.signal }).then((r) => {
      clearTimeout(timer);
      // Its server answered, and with an error: the list is not there, and the device is not asked.
      if (!r.ok) bad = r.status === 404 ? 'not_found' : r.status === 401 || r.status === 403 ? 'denied' : 'io';
      return r.ok ? r.text() : '';
    }).then((text) => (bad ? undefined : m3u(text, at.u)), () => 0);
    if (gen !== S.gen) return;
    if (bad) {
      Object.assign(S, { busy: false, err: bad });
      at.rows = [];
      tell();
      return;
    }
  }
  if (at.all) {
    // All of it is here: its groups, the channels of one, the ones with a word, eighty at a time.
    const f = at.i || '';
    const groups = {};
    at.all.forEach((c) => c.n.split(';').forEach((g) => { groups[g] = (groups[g] || 0) + 1; }));
    const names = Object.keys(groups);
    const list = f ? at.all.filter((c) => (f[0] === 'g' ? c.n.split(';').includes(f.slice(2)) : low(c.t).includes(low(f.slice(2)))))
      : names.length > 1 ? names.map((n) => ({ k: 'g', t: n, n: String(groups[n]) })) : at.all;
    at.lim = more ? at.lim + 80 : 80;
    at.rows = list.slice(0, at.lim);
    at.next = at.lim < list.length ? at.lim : undefined;
    S.busy = false;
    tell();
    return;
  }
  const a = { kind: at.k || '', from: more ? at.next : 0 };
  let r = { ok: true };
  if (at.i) a.id = at.i;
  // Address and folder together may be more than a command carries: then the address first.
  if (bytes(at.u) + bytes(at.i) < 230) a.url = at.u;
  else r = await ctx.read('net.at', { url: at.u });
  r = r.ok ? await ask(ctx, 'net.open', a) : { err: r.status };
  if (gen !== S.gen) return;
  S.busy = false;
  if (r.err) {
    S.err = r.err;
  } else {
    // What an address was found to be is kept with it: the next time it is not found again.
    // Something to play is played: sound on the deck, the rest on the screen.
    const play = /audio|video|mjpeg|photo/.test(r.kind);
    const kind = S === TVN && (play || r.kind === 'none') ? (r.kind === 'audio' ? 'video' : r.kind === 'none' ? 'page' : r.kind) : at.k || r.kind;
    if (at.id && !at.k && kind !== 'none') ctx.read('place.set', { id: at.id, name: at.t, url: at.u, kind }).then(() => placeLoad(ctx));
    if (play || kind === 'page') {
      S.path.pop();
      if (S === TVN) tvPlay([{ k: 'm', t: at.t, u: at.u, h: HOW[kind] || 'v' }], 0);
      else pQueue([{ k: 'a', t: at.t, u: at.u }], 0);
    } else {
      at.k = kind === 'none' ? at.k : kind;
      // The picture of a podcast is the one of its episodes.
      at.rows = (more && at.rows ? at.rows : []).concat((r.items || []).map((e) => (e.l || !r.image ? e : Object.assign(e, { l: r.image }))));
      at.next = r.next;
    }
  }
  tell();
}
function enter(ctx, S, node) {
  if (S.busy) return;
  S.path.push(node);
  load(ctx, S);
}
// Back to the first to folders of the path: what they hold is still there. Also while something
// is being read: it is not waited for any more.
function back(S, to) {
  S.gen++;
  S.busy = false;
  S.path.length = to;
  S.err = '';
  tell();
}
// The podcasts with a word in their name, from the directory of Apple; from fyyd when that one
// does not answer.
async function podFind(word, land) {
  let list;
  try {
    const d = await getJson('https://itunes.apple.com/search?media=podcast&limit=30&term=' + encodeURIComponent(word) + (land ? '&country=' + land : ''));
    list = d.results.map((x) => ({ u: x.feedUrl, t: x.collectionName, n: x.artistName, l: x.artworkUrl100 }));
  } catch (e) {
    const d = await getJson('https://api.fyyd.de/0.2/search/podcast?count=30&title=' + encodeURIComponent(word));
    list = d.data.map((x) => ({ u: x.xmlURL, t: x.title, n: x.author, l: x.smallImageURL }));
  }
  return list.filter((x) => x.u).map((x) => Object.assign(x, { k: 'f', pk: 'feed' }));
}
// What an address for the television is, when it says so itself. Else the device is asked.
const guess = (u) => (/youtu\.?be|windy\.com|\/embed/i.test(u) ? 'page' : VIDEO.test(u) ? 'video' : /\.(jpe?g|png|gif)(\?|$)|snapshot|capture/i.test(u) ? 'photo'
  : /mjpe?g|:81\/stream|video\.cgi/i.test(u) ? 'mjpeg' : '');

// The lists of channels others keep on the web, to open with a tap or to keep with the star:
// what each is, where it is, who keeps it. The page reads them where they are.
const IPTV = 'https://iptv-org.github.io/iptv/';
const RAW = 'https://raw.githubusercontent.com/';
// Italy from three keepers, then every country (the lists open on their countries), then the themes.
const READY = [['it', IPTV + 'countries/it.m3u', 'iptv-org'],
  ['it', RAW + 'Free-TV/IPTV/master/playlists/playlist_italy.m3u8', 'Free-TV'],
  ['it', RAW + 'BuddyChewChew/app-m3u-generator/refs/heads/main/playlists/samsungtvplus_it.m3u', 'Samsung TV Plus'],
  ['lands', IPTV + 'index.country.m3u', 'iptv-org'],
  ['lands', RAW + 'Free-TV/IPTV/master/playlist.m3u8', 'Free-TV']]
  .concat(['news', 'movies', 'series', 'entertainment', 'music', 'sports', 'kids', 'animation', 'documentary', 'science', 'culture', 'cooking', 'travel',
    'lifestyle', 'comedy', 'classic', 'weather'].map((c) => [c, IPTV + 'categories/' + c + '.m3u', 'iptv-org']));
// What a list says of a channel in its name: said under it, in the language of who reads.
const TAGS = /\s*\[(Geo-blocked|Not 24\/7)\]/gi;

// The channels this browser found on or off. m: for each the hour it was proved, minus when it
// was off. s: the ones that answer but do not let a page read what, until the page is closed.
// run, n, of: the proof going on. all: the ones off are shown too.
const LIVE = { m: ls('live') || {}, s: {}, run: 0, n: 0, of: 0, all: false };
const hourNow = () => Math.floor(Date.now() / 3600000);
// 1 on, 0 off, undefined not known or proved too long ago.
function liveOf(u, hours) {
  const h = LIVE.m[hid(u)];
  return h && hourNow() - Math.abs(h) < hours ? +(h > 0) : undefined;
}
function mark(u, on) {
  LIVE.m[hid(u)] = on ? hourNow() : -hourNow();
  clearTimeout(LIVE.tz);
  LIVE.tz = setTimeout(() => {
    // No more than four thousand: the oldest go.
    Object.keys(LIVE.m).sort((a, b) => Math.abs(LIVE.m[b]) - Math.abs(LIVE.m[a])).slice(4000).forEach((k) => delete LIVE.m[k]);
    ls('live', LIVE.m);
  }, 1500);
}
// A channel asked as a player asks it: 1 it answers and is what it says, 0 it does not, -1 it
// answers but a page is not let to read what, or no page can ask it. That one stays in sight,
// and is proved when it is chosen.
// A stream in pieces is followed to the end: its list names the lists of its qualities, the first
// of those names the pieces, and the last piece is asked for. A channel switched off often still
// gives its lists, and nothing behind them.
async function probe(u) {
  if (!/^https?:/i.test(u) || (location.protocol === 'https:' && /^http:/i.test(u))) return -1;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 9000);
  try {
    let r = await fetch(u, { signal: stop.signal, cache: 'no-store' });
    if (!r.ok) return 0;
    // A stream in pieces says so in its address, or, reached through another address, in its kind.
    if (!/\.m3u8(\?|$)/i.test(r.url || u) && !/mpegurl/i.test(r.headers.get('content-type') || '')) return 1;
    for (let n = 0; n < 2; n++) {
      const text = await r.text();
      const rows = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && l[0] !== '#');
      if (!/#EXT/.test(text) || !rows.length) return 0;
      const piece = /#EXTINF/.test(text);
      u = new URL(rows[piece ? rows.length - 1 : 0], r.url || u).href;
      r = await fetch(u, { signal: stop.signal, cache: 'no-store' });
      if (!r.ok) return 0;
      if (piece) break;
    }
    return 1;
  } catch (e) {
    if (stop.signal.aborted) return 0;
    try {
      await fetch(u, { mode: 'no-cors', signal: stop.signal, cache: 'no-store' });
      return -1;
    } catch (e2) {
      return 0;
    }
  } finally {
    // A stream without an end is not downloaded: its first answer was enough.
    clearTimeout(timer);
    stop.abort();
  }
}
// The channels in sight not proved yet (again: all of them), six at a time. The rows are drawn
// again a few times a second, not at each answer. Another proof, or nobody looking, ends it.
async function prove(rows, hours, again) {
  const run = ++LIVE.run;
  const todo = rows.filter((e) => e.k === 'c' && (again || (liveOf(e.u, hours) === undefined && !LIVE.s[e.u])));
  Object.assign(LIVE, { n: 0, of: todo.length });
  tell();
  let i = 0;
  const show = () => {
    if (!LIVE.tk) LIVE.tk = setTimeout(() => { LIVE.tk = 0; tell(); }, 400);
  };
  const one = async () => {
    while (i < todo.length && run === LIVE.run) {
      const u = todo[i++].u;
      const r = await probe(u);
      // What a page cannot read only the browser's own player can show: where there is none
      // for the streams in pieces, that channel is off for this browser.
      if (r < 0 && /\.m3u8(\?|$)/i.test(u) && !document.createElement('video').canPlayType('application/vnd.apple.mpegurl')) {
        mark(u, 0);
      } else if (r < 0) {
        LIVE.s[u] = 1;
        delete LIVE.m[hid(u)];
      } else {
        mark(u, r);
      }
      if (run === LIVE.run) LIVE.n++;
      show();
    }
  };
  await Promise.all([0, 0, 0, 0, 0, 0].map(one));
  if (run === LIVE.run) LIVE.of = 0;
  show();
}

const SOURCES = [['srv', 'pod', 'adr', 'spo', 'loc'], ['ch', 'cam', 'vid', 'loc']];
const ICON = { d: 'rk-folder', g: 'rk-folder', s: 'server', l: 'scroll-text', f: 'rk-rss', p: 'link', a: 'rk-music', v: 'play', c: 'play', t: 'scroll-text', m: 'eye',
  sd: 'monitor-smartphone', sl: 'scroll-text', st: 'rk-music' };

// The sources and what they hold, for the player and, with tv, for the television: the same
// lists, the same folders, another thing done with what is chosen.
function Net({ ctx, T, doc, tv }) {
  const { html, ui, useEffect, useState } = ctx;
  useRadio(ctx);
  const S = tv ? TVN : N;
  const [ask2, setAsk] = useState(null);
  const at = S.path[S.path.length - 1];
  const now = tv ? V.e : P.state !== 'stop' && P.q[P.i];
  const home = (doc.country || (navigator.language || '').split('-')[1] || '').toUpperCase();
  const src = S.src;
  const hours = doc.tvLiveH || 12;
  useEffect(() => {
    // The login made on the page of Spotify comes back here after the # of the address, the part
    // a browser sends to no server: taken, removed from the address, kept by the device.
    const m = /(?:^#|[/&])spot=([^/&]+)/.exec(location.hash);
    if (m) {
      history.replaceState(null, '', location.pathname + location.search + location.hash.replace(m[0], ''));
      N.src = 'spo';
      ctx.act('spot.set', { token: decodeURIComponent(m[1]) }, T('kept')).then(tell);
    }
    if (!N.places) placeLoad(ctx);
    // The media servers are looked for once, when they are first in sight: then with their key.
    if (!N.srv && (src === 'srv' || src === 'vid')) findServers(ctx, S);
  }, [src]);
  // Spotify in sight: what it plays and where, now and every few seconds.
  useEffect(() => {
    if (tv || src !== 'spo' || !doc.spotify) return undefined;
    if (!SP.rows) spRows(ctx);
    spLook(ctx);
    const timer = setInterval(() => { if (!document.hidden) spLook(ctx); }, 4000);
    return () => clearInterval(timer);
  }, [src, doc.spotify]);
  // A group of channels in sight: the ones not proved yet are, by themselves when the settings
  // say so. Who goes elsewhere ends the proof.
  const group = tv && at && at.rows;
  useEffect(() => {
    if (!group) return undefined;
    if (doc.tvLive !== false) prove(group, hours);
    return () => {
      LIVE.run++;
      LIVE.of = 0;
    };
  }, [group, doc.tvLive]);

  const places = (N.places || []).map(kept);
  const isKept = (e) => places.some((p) => p.u === e.u);
  const mine = (k) => places.filter((p) => k.includes(p.k));
  const root = { srv: N.srv || [], pod: N.pods || mine('f'), adr: mine('ap'), spo: doc.spotify ? SP.rows || [] : [],
    loc: S.local, ch: mine('t'), cam: mine('m'), vid: (N.srv || []).concat(mine('p')) }[src];
  // Of what a folder holds, the television shows what is to watch and the player what is to listen to.
  const rows = (at ? at.rows || [] : root).filter((e) => (tv ? !'al'.includes(e.k) : !'vc'.includes(e.k)));
  // Of the channels the ones found off are left out, until they are asked for: also of the zapping.
  const chans = tv ? rows.filter((e) => e.k === 'c') : [];
  // 1 on, 0 off, -1 it answers but does not let a page read what; undefined not proved.
  const state = (e) => {
    if (!tv || e.k !== 'c') return undefined;
    const st = liveOf(e.u, hours);
    return st === undefined && LIVE.s[e.u] ? -1 : st;
  };
  const count = (v) => chans.filter((e) => state(e) === v).length;
  const nOff = count(0);
  const shown = LIVE.all || !nOff ? rows : rows.filter((e) => state(e) !== 0);
  const plays = shown.filter((e) => (tv ? 'vcm'.includes(e.k) : e.k === 'a'));
  // The lists others keep, the ones not kept here yet.
  const ready = tv && !at && src === 'ch' ? READY.map(([id, u, who]) => ({ k: 't', pk: 'iptv', rd: 1, u, t: T('rd.' + id) + ' \u00B7 ' + who, n: u.replace(/^https?:\/\//, '') }))
    .filter((e) => !isKept(e)) : [];

  const pickSrc = (id) => {
    Object.assign(S, { src: id, path: [], err: '', busy: false, gen: S.gen + 1 });
    N.pods = null;
    tell();
  };
  const open = (e) => {
    if (e.k[0] === 's' && e.k[1]) spPlay(ctx, e);
    else if (tv && 'vcm'.includes(e.k)) tvPlay(plays, plays.indexOf(e));
    else if (e.k === 'a') pQueue(plays, plays.indexOf(e));
    else if (e.k === 'g') enter(ctx, S, { k: 'iptv', u: at.u, i: 'g:' + e.t, t: e.t || T('noGroup'), all: at.all });
    else enter(ctx, S, e.k === 's' ? { k: 'dlna', u: e.u, i: '0', t: e.t } : e.k === 'd' && at && at.k === 'dlna' ? { k: 'dlna', u: at.u, i: e.i, t: e.t }
      : { k: e.k === 'l' ? 'list' : e.k === 'd' ? 'web' : e.pk || '', u: e.u, t: e.t, id: e.id });
  };
  const keep = async (e) => {
    if (bytes(e.u) > 179) {
      ctx.toast(T('long'));
      return false;
    }
    const r = await ctx.act('place.set', { id: 'p' + hid(e.u), name: cut(e.t, 43), url: e.u, kind: e.pk || '' }, T('kept'));
    if (r.ok) placeLoad(ctx);
    return r.ok;
  };
  const drop = async (e) => {
    if (!(await ctx.confirm(T('dropAdr') + ': ' + e.t + '?'))) return;
    await ctx.command('place.remove', { id: e.id });
    placeLoad(ctx);
  };
  // A new address: what it is, when its form says it; for the television the device is asked
  // when it does not, at the first opening.
  const add = () => setAsk({ title: T('addAdr'), fields: [{ label: T('customName'), max: 43 }, { label: T(tv ? 'tvUrl' : 'adrUrl'), max: 179 }],
    done: async ([n, u]) => {
      // What is not http no browser can ask for: said, and not kept.
      if (tv && /^[a-z][\w+.-]*:\/\//i.test(u) && !/^https?:/i.test(u)) {
        ctx.toast(T('tv.e.rtsp'));
        return;
      }
      const url = /^https?:\/\//i.test(u) ? u : 'http://' + u;
      let pk = src === 'ch' ? 'iptv' : src === 'cam' ? guess(url) : /soundcloud\.com/i.test(url) ? 'sc' : AUDIO.test(url) ? 'audio' : '';
      // A camera whose address does not say what it gives: the device looks once, and it is kept
      // here as what it is. What is neither pictures nor a film is a page to show.
      if (src === 'cam' && !pk) {
        const gen = ++S.gen;
        S.busy = true;
        tell();
        const r = bytes(url) < 230 ? await ask(ctx, 'net.open', { url }) : {};
        if (gen === S.gen) S.busy = false;
        pk = /^(mjpeg|photo|video)$/.test(r.kind) ? r.kind : r.kind === 'audio' ? 'video' : 'page';
        // What cannot be shown from a page is said now, and not kept: an address that wants a
        // name and a password, a page that refuses to be shown inside another.
        const no = r.err === 'denied' ? 'tv.e.auth' : r.err === 'not_found' ? 'n.not_found' : pk === 'page' && r.alone ? 'tv.e.alone' : '';
        tell();
        if (no) {
          ctx.toast(T(no));
          return;
        }
      }
      keep({ t: n, u: url, pk });
    } });
  const code = () => setAsk({ title: T('sp.code'), fields: [{ label: T('sp.code'), max: 240 }], done: ([c]) => ctx.act('spot.set', { token: c }, T('kept')) });
  const search = async (ev) => {
    ev.preventDefault();
    const word = S.word.trim();
    if (!word || S.busy) return;
    if (src === 'spo') {
      spRows(ctx, word);
      return;
    }
    if (tv) {
      enter(ctx, S, { k: 'iptv', u: S.path[0].u, i: 'q:' + word, t: '\u201C' + word + '\u201D', all: S.path[0].all });
      return;
    }
    const gen = ++S.gen;
    S.busy = true;
    S.err = '';
    tell();
    const list = await podFind(word, home).catch(() => null);
    if (gen !== S.gen) return;
    S.busy = false;
    N.pods = list;
    if (!list) S.err = 'timeout';
    tell();
  };
  // The files of this phone or PC: an address of the page for each, which lasts as the page does.
  const files = (ev) => {
    S.local.forEach((y) => { if (!P.q.includes(y) && y !== V.e) URL.revokeObjectURL(y.u); });
    S.local = [...ev.target.files].filter((f) => (tv ? /^video\//.test(f.type) || VIDEO.test(f.name) : /^audio\//.test(f.type) || AUDIO.test(f.name)))
      .sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, undefined, { numeric: true }))
      .map((f) => ({ k: tv ? 'v' : 'a', t: f.name.replace(/\.[^.]+$/, ''), u: URL.createObjectURL(f), n: (f.webkitRelativePath || '').split('/').slice(0, -1).join(' / ') }));
    ev.target.value = '';
    tell();
  };

  const row = (e) => {
    const lit = now && now.u === e.u;
    const st = state(e);
    const tap = () => open(e);
    return html`<div class=${'rk-r' + (lit ? ' now' : '') + (st === 0 ? ' dim' : '')} key=${e.k + (e.i || e.u)} role="listitem" tabindex="0" onClick=${tap}
        onKeyDown=${(ev) => { if (ev.key === 'Enter') tap(); }} data-rk-row=${e.k}>
      ${e.l ? html`<img src=${e.l} alt="" loading="lazy" onError=${(ev) => { ev.target.style.visibility = 'hidden'; }}/>`
        : html`<span class="ph"><${ui.Icon} name=${ICON[e.k]} size=${20}/></span>`}
      <div class="rk-rn">${lit && !tv && P.state === 'play' && html`<span class="rk-bars"><i></i><i></i><i></i></span>`}${
        st !== undefined && html`<i class=${'rk-lt' + (st > 0 ? ' on' : st < 0 ? ' q' : '')} data-rk-live=${st}></i>`}${(e.t || T('noGroup')).replace(TAGS, '')}</div>
      <div class="rk-ra" onClick=${(ev) => ev.stopPropagation()} onKeyDown=${(ev) => ev.stopPropagation()}>
        ${e.id && html`<button type="button" class="rk-b sm" title=${T('dropAdr')} aria-label=${T('dropAdr')} onClick=${() => drop(e)}
          data-rk-drop=${e.id}><${ui.Icon} name="trash-2" size=${15}/></button>`}
        ${(e.k === 'f' || e.rd) && !e.id && html`<button type="button" class=${'rk-b sm' + (isKept(e) ? ' lit' : '')} title=${T('keep')} aria-label=${T('keep')}
          disabled=${isKept(e)} onClick=${() => keep(e)} data-rk-keep=${e.u}><${ui.Icon} name="rk-star" size=${16} cls="rk-f"/></button>`}
      </div>
      <div class="rk-rs">${[e.k === 'c' ? (e.n || '').replace(/;/g, ', ') : e.n, e.s && clock(e.s), /\[Geo-blocked\]/i.test(e.t) && T('tv.geo'), /\[Not 24\/7\]/i.test(e.t) && T('tv.part')].filter(Boolean).join(' \u00B7 ')}</div>
    </div>`;
  };
  const key = (icon, text, fn, data) => html`<button type="button" class="rk-b sm" title=${text} aria-label=${text} onClick=${fn} data-rk=${data}>
    <${ui.Icon} name=${icon} size=${15}/></button>`;
  const pick = (icon, text, dir) => html`<label class="rk-b"><${ui.Icon} name=${icon} size=${16}/>${text}
    <input type="file" accept=${tv ? 'video/*' : 'audio/*'} multiple hidden webkitdirectory=${dir} onChange=${files} aria-label=${text}/></label>`;
  // Spotify before it can be used: the key of the owner, then the login on its page.
  const spot = src === 'spo' && !doc.spotify && html`<p class="rk-note" data-rk="spnote">${T(doc.spotifyId ? 'sp.in' : 'sp.id', { url: doc.spotifyBack })}</p>
    <div class="rk-c" style="justify-content:flex-start">
      ${doc.spotifyId && html`<a class="rk-b" data-rk="splogin" href=${doc.spotifyBack + '?id=' + doc.spotifyId + '&back=' + encodeURIComponent(location.href)}>${T('sp.go')}</a>
      <button type="button" class="rk-b" onClick=${code} data-rk="spcode">${T('sp.code')}</button>`}
      ${key('info', T('sp.how'), () => { S.info = 1; tell(); }, 'spinfo')}
    </div>
    ${S.info && html`<${ui.Modal} title=${T('sp.how')} icon="info" onClose=${() => { S.info = 0; tell(); }}>
      <ol style="margin:0;padding-left:20px;line-height:1.5" data-rk="spsteps">${[1, 2, 3, 4, 5, 6].map((n) => html`<li key=${n}>${T('sp.s' + n, { url: doc.spotifyBack })}</li>`)}</ol>
    <//>`}`;
  const none = at ? 'empty' : { srv: 'noSrv', vid: 'noSrv', pod: N.pods ? 'podNone' : 'noPod', adr: 'noAdr', loc: 'noLoc', ch: 'noCh', cam: 'noCam', spo: 'sp.none' }[src];
  const waiting = S.busy && (at ? !at.rows : (src === 'srv' || src === 'vid') && !N.srv);
  const find = src === 'pod' || (src === 'spo' && doc.spotify) || (at && S.path[0].k === 'iptv');
  return html`<div class="rk-p" data-rk="net">
    <div class="rk-h rk-chips">
      ${SOURCES[tv ? 1 : 0].map((id) => html`<button type="button" key=${id} class=${'rk-ch' + (src === id ? ' on' : '')} onClick=${() => pickSrc(id)}
        data-rk-src=${id}>${T('s.' + id)}</button>`)}
      <span class="rk-sp rk-chips">
        ${!tv && plays.length > 1 && key('play', T('playAll'), () => pQueue(plays, 0), 'playall')}
        ${!at && (src === 'srv' || src === 'vid') && key('refresh-cw', T('find'), () => findServers(ctx, S), 'find')}
        ${!at && 'adr ch cam vid'.includes(src) && key('plus', T('addAdr'), add, 'add')}
        ${src === 'cam' && plays.length > 1 && key('layout-grid', T('tv.mos'), () => { V.mos = !V.mos; V.q = plays; tell(); }, 'mos')}
        ${src === 'spo' && doc.spotify && key('log-out', T('sp.out'), () => ctx.act('spot.out', {}, ctx.t('done')), 'spout')}
      </span>
    </div>
    ${at && html`<div class="rk-cr" data-rk="path"><button type="button" onClick=${() => back(S, 0)}>${T('s.' + src)}</button>
      ${S.path.map((p, i) => html`<span key=${i}>\u203A</span><button type="button" key=${'b' + i} disabled=${i === S.path.length - 1}
        onClick=${() => back(S, i + 1)}>${p.t}</button>`)}</div>`}
    ${find && html`<form class="rk-bar" onSubmit=${search}>
      <input class="rk-in" value=${S.word} placeholder=${T('f.' + src)} aria-label=${T('f.' + src)} enterkeyhint="search"
        onInput=${(ev) => { S.word = ev.target.value; if (!S.word) { N.pods = null; if (src === 'spo') spRows(ctx); } tell(); }} data-rk="nettext"/>
      <button class="rk-b" title=${T('search')} aria-label=${T('search')} data-rk="netfind"><${ui.Icon} name="search" size=${18}/></button>
    </form>`}
    ${!at && src === 'loc' && html`<div class="rk-c" style="justify-content:flex-start">${pick('upload', T('files'), false)}
      ${'webkitdirectory' in document.createElement('input') && pick('rk-folder', T('folder'), true)}</div>`}
    ${spot}
    ${S.err && html`<p class="rk-s err" data-rk="neterr">${T('n.' + (/^(timeout|not_found|denied|busy|unsupported|invalid|no_mem|spdev|spout|spprem|spuser)$/.test(S.err) ? S.err : 'io'))}</p>`}
    ${chans.length > 0 && html`<div class="rk-pv" data-rk="live">
      <span class="rk-s" data-rk="livesay" title=${T('tv.lv', { on: count(1), off: nOff, q: count(-1) })}>${LIVE.of ? T('tv.try', { n: LIVE.n, of: LIVE.of })
        : html`<i class="rk-lt on"></i>${count(1)}<i class="rk-lt"></i>${nOff}<i class="rk-lt q"></i>${count(-1)}`}</span>
      ${nOff > 0 && html`<button type="button" class=${'rk-ch' + (LIVE.all ? ' on' : '')} onClick=${() => { LIVE.all = !LIVE.all; tell(); }} data-rk="liveall">${T('tv.all')}</button>`}
      ${key('refresh-cw', T('tv.again'), () => prove(chans, hours, 1), 'liveagain')}
    </div>`}
    <div class=${'rk-l' + (S.busy ? ' rk-off' : '')} role="list">
      ${waiting ? html`<div class="rk-e rk-wait">${T(at ? 'reading' : 'finding')}</div>`
        : shown.length ? shown.map(row) : !S.err && !spot && html`<div class="rk-e">${T(none)}</div>`}
    </div>
    ${at && at.next !== undefined && html`<div class="rk-c"><button type="button" class="rk-b" disabled=${S.busy} onClick=${() => load(ctx, S, 1)}
      data-rk="netmore">${T('more')}</button></div>`}
    ${ready.length > 0 && html`<p class="rk-note" data-rk="ready">${T('tv.ready')}</p><div class="rk-l" role="list">${ready.map(row)}</div>`}
    ${ctx.where() !== 'local' && html`<p class="rk-note">${T('cloudNote')}</p>`}
    ${ask2 && html`<${Ask} ctx=${ctx} title=${ask2.title} fields=${ask2.fields} onClose=${() => setAsk(null)}
      onDone=${(v) => { setAsk(null); ask2.done(v); }}/>`}
  </div>`;
}

function Player({ ctx }) {
  const { html, t } = ctx;
  const T = (key, args) => t('mod.espwebmedia.' + key, args);
  const doc = ctx.useDoc() || {};
  useRadio(ctx);
  return html`<style>${STYLE}</style><div ...${dress()}>
    <${Deck} ctx=${ctx} T=${T}/>
    <${Eq} ctx=${ctx} T=${T} cv=${1}/>
    <${Net} ctx=${ctx} T=${T} doc=${doc}/>
    <p class="rk-note" style="margin:0 4px">${T('phelp', { max: doc.placesMax || 0 })}</p>
  </div>`;
}

// ---------------------------------------------------------------- the television

// What is on the screen. q: what to zap among, the list in sight when one of it was chosen. e:
// the one on. n: how many were put on, for the name that shows a moment at each. mos: the
// cameras all together.
const V = { q: [], i: -1, e: null, state: 'stop', err: '', mos: false, n: 0 };
function tvPlay(list, i) {
  Object.assign(V, { q: list, i, e: list[i], state: 'wait', err: '', mos: false, n: V.n + 1 });
  tell();
}
// A page that shows another: YouTube wants its own address for that.
const embed = (u) => {
  const m = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|live\/|embed\/))([\w-]{6,})/.exec(u);
  return m ? 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1&mute=1' : u;
};

// One thing shown, as it has to be: a film or a stream in a player, the pictures of a camera as
// they come, one picture asked again every few seconds, a page inside this one. small: one of
// many, silent and without keys.
function Screen({ ctx, e, small, sec }) {
  const { html, useRef, useEffect, useState } = ctx;
  const v = useRef(null);
  const [n, setN] = useState(0);
  const how = e.h || 'v';
  const say = (state, err) => {
    if (small || V.e !== e) return;
    // A channel that came on, or gave no signal, is remembered so.
    if (e.k === 'c' && (state === 'play' || err === 'down')) mark(e.u, state === 'play');
    V.state = state;
    V.err = err || '';
    tell();
  };
  useEffect(() => {
    if (how !== 'p') return undefined;
    const timer = setInterval(() => setN((x) => x + 1), (sec || 5) * 1000);
    return () => clearInterval(timer);
  }, [e.u, sec]);
  useEffect(() => {
    const el = v.current;
    if (how !== 'v' || !el) return undefined;
    // What does not travel by http (RTSP, UDP, RTMP) no browser can ask for: said, not tried.
    if (!/^(https?|blob):/i.test(e.u)) {
      say('err', 'rtsp');
      return undefined;
    }
    let url = e.u;
    let hls = /\.m3u8(\?|$)/i.test(url);
    // A stream in pieces (HLS) is left to the browser only where that is its trade, on Apple.
    // Elsewhere hls.js plays it, that keeps sound and pictures together: the player Chrome has of
    // its own since 2025 lets them drift apart. The browser's own is then the second try, for the
    // servers that do not let a page read them.
    const can = !!el.canPlayType('application/vnd.apple.mpegurl');
    const apple = /AppleWebKit/.test(navigator.userAgent) && !/Chrom|Android/.test(navigator.userAgent);
    let other = null;
    let dead = false;
    const alone = () => {
      if (dead) return;
      el.onerror = () => say('err', 'down');
      el.src = url;
      el.play().catch(() => {});
    };
    // What the browser does not play by itself is given to a player taken from the Internet: one
    // for the streams in pieces (HLS), one for the ones of a television server (MPEG-TS, FLV).
    const outside = () => {
      if (dead || other) return;
      if (!window.MediaSource) {
        say('err', 'fmt');
        return;
      }
      other = lib(...(hls ? HLSJS : TSJS)).then((Lb) => {
        if (dead) return null;
        if (hls) {
          const p = new Lb({ backBufferLength: 30 });
          let healed = 0;
          p.on(Lb.Events.ERROR, (ev, x) => {
            if (!x.fatal || dead) return;
            // A piece that cannot be decoded: once, the player starts again from there.
            if (x.type === Lb.ErrorTypes.MEDIA_ERROR && !healed++) {
              p.recoverMediaError();
              return;
            }
            p.destroy();
            if (can) alone();
            else say('err', 'down');
          });
          p.loadSource(url);
          p.attachMedia(el);
          return p;
        }
        const p = Lb.createPlayer({ type: /\.flv(\?|$)/i.test(url) ? 'flv' : 'mpegts', isLive: true, url });
        p.on(Lb.Events.ERROR, () => say('err', /^http:/.test(url) && location.protocol === 'https:' ? 'http' : 'fmt'));
        p.attachMediaElement(el);
        p.load();
        Promise.resolve(p.play()).catch(() => {});
        return p;
      }, () => (hls && can ? alone() : say('err', 'lib')));
    };
    // Nothing on the screen after a quarter of a minute: no signal, whatever the player thinks.
    const dog = setTimeout(() => { if (V.state === 'wait') say('err', 'down'); }, 15000);
    el.onerror = outside;
    el.onplaying = () => {
      clearTimeout(dog);
      say('play');
      // One sound at a time: the radio and the player stop when the television speaks.
      if (!small && !el.muted) {
        if (R.state !== 'stop') stop();
        pStop();
      }
    };
    el.volume = R.vol;
    const go = () => {
      if (dead) return;
      if (hls && !(can && (apple || !window.MediaSource))) outside();
      else el.src = url;
      el.play().catch(() => {});
    };
    // An address with no ending, as the one of a channel reached through another address, is
    // asked what it is: a stream in pieces is played as one, from where it really is.
    if (!hls && /^https?:/i.test(url) && !/\.\w{2,5}$/.test(url.split(/[?#]/)[0])) {
      const ask = new AbortController();
      fetch(url, { signal: ask.signal, cache: 'no-store' }).then((r) => {
        if (/mpegurl/i.test(r.headers.get('content-type') || '') || /\.m3u8(\?|$)/i.test(r.url)) {
          hls = true;
          url = r.url || url;
        }
        ask.abort();
      }, () => {}).then(go);
    } else {
      go();
    }
    if (!small) V.v = el;
    return () => {
      dead = true;
      clearTimeout(dog);
      el.onerror = el.onplaying = null;
      if (other) other.then((p) => p && p.destroy());
      el.removeAttribute('src');
      el.load();
      if (V.v === el) V.v = null;
    };
  }, [e.u]);
  return how === 'v' ? html`<video ref=${v} playsinline autoplay controls=${!small} muted=${small || R.mute}></video>`
    : how === 'f' ? html`<iframe src=${embed(e.u)} title=${e.t} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen
        onLoad=${() => say('play')}></iframe>`
      : html`<img src=${how === 'p' ? e.u + (e.u.includes('?') ? '&' : '?') + '_=' + n : e.u} alt="" onLoad=${() => say('play')} onError=${() => say('err', 'down')}/>`;
}

// The television set: the screen, the name of what is on for a moment, and the keys of a remote.
function TvSet({ ctx, T, doc }) {
  const { html, ui, useRef, useState } = ctx;
  const r = useRadio(ctx);
  const [pick, setPick] = useState(false);
  const box = useRef(null);
  const e = V.e;
  const zap = (d) => { if (V.q.length) tvPlay(V.q, (V.i + d + V.q.length) % V.q.length); };
  const full = () => {
    const el = box.current;
    (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
  };
  const btn = (icon, title, fn, cls, text, data, off) => html`<button type="button" class=${'rk-b ' + (cls || '')} title=${title} aria-label=${title}
    onClick=${fn} data-rk=${data} disabled=${off}>${icon && html`<${ui.Icon} name=${icon} size=${18}/>`}${text}</button>`;
  return html`<div class="rk-p" data-rk="tv">
    <div class="rk-h"><span class="rk-logo">Esp<b>WebMedia</b></span><span class="rk-tag">TV</span>
      <span class="rk-sp rk-tag" data-rk="tvstate">${V.mos ? T('tv.mos') : e ? T('tv.' + V.state) + ' ' + (V.i + 1) + '/' + V.q.length : ''}</span>
      ${btn('layout-grid', T('look'), () => setPick(!pick), 'sm' + (pick ? ' lit' : ''), '', 'look')}</div>
    ${pick && html`<${Looks} ctx=${ctx} T=${T}/>`}
    <div class="rk-tv" ref=${box} data-rk="screen">
      ${V.mos ? html`<div class="rk-mos" style=${V.q.length > 4 ? '' : 'grid-template-columns:1fr 1fr'}>${V.q.slice(0, 6).map((c, i) => html`<div key=${c.u} onClick=${() => tvPlay(V.q, i)} data-rk-tile=${i}>
          <${Screen} ctx=${ctx} e=${c} small=${1} sec=${doc.camSec}/><span>${c.t}</span></div>`)}</div>`
        : e ? html`<${Screen} key=${e.u} ctx=${ctx} e=${e} sec=${doc.camSec}/><div class="rk-osd" key=${V.n}><b>${V.i + 1}</b>${(e.t || '').replace(TAGS, '')}</div>`
          : html`<div class="rk-nos"><${ui.Icon} name="monitor-smartphone" size=${40}/>${T('tv.pick')}</div>`}
      ${V.state === 'err' && !V.mos && html`<div class="rk-nos rk-snow" data-rk="tverr"><b>${T('tv.no')}</b>${T('tv.e.' + V.err)}</div>`}
    </div>
    <div class="rk-c">
      ${btn('rk-prev', T('tv.prev'), () => zap(-1), '', 'CH', 'tvprev', V.q.length < 2)}
      ${btn('rk-stop', T('tv.off'), () => { Object.assign(V, { e: null, state: 'stop', mos: false }); tell(); }, 'big', '', 'tvstop', !e && !V.mos)}
      ${btn('rk-next', T('tv.next'), () => zap(1), '', 'CH', 'tvnext', V.q.length < 2)}
      <${Knob} ctx=${ctx} T=${T}/>
      ${btn(r.mute ? 'rk-mute' : 'rk-vol', T('mute'), setMute, r.mute ? 'lit' : '')}
      ${btn('monitor-smartphone', T('tv.full'), full, '', '', 'tvfull', !e && !V.mos)}
    </div>
  </div>`;
}

function Tv({ ctx }) {
  const { html, t } = ctx;
  const T = (key, args) => t('mod.espwebmedia.' + key, args);
  const doc = ctx.useDoc() || {};
  useRadio(ctx);
  return html`<style>${STYLE}</style><div ...${dress()}>
    <${TvSet} ctx=${ctx} T=${T} doc=${doc}/>
    <${Net} ctx=${ctx} T=${T} doc=${doc} tv=${1}/>
    <p class="rk-note" style="margin:0 4px">${T('tv.help', { sec: doc.camSec || 5, h: doc.tvLiveH || 12 })}</p>
  </div>`;
}

export default {
  uiApi: 1,
  icons: {
    'rk-prev': '<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" x2="5" y1="19" y2="5"/>',
    'rk-next': '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" x2="19" y1="5" y2="19"/>',
    'rk-stop': '<rect width="16" height="16" x="4" y="4" rx="2"/>',
    'rk-star': '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    'rk-vol': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    'rk-mute': '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/>',
    'rk-folder': '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    'rk-music': '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    'rk-rss': '<path d="M4 11a9 9 0 0 1 9 9"/><path d="M4 4a16 16 0 0 1 16 16"/><circle cx="5" cy="19" r="1"/>',
    'rk-shuf': '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.97a4 4 0 0 0 3.3-1.7l5.46-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.97a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.04a4 4 0 0 1-3.3-1.8l-.36-.45"/>',
    'rk-rep': '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  },
  // The phrases of the console this page uses, with their keys (F31 of the server).
  same: {
    'mod.espwebmedia.all': 'log.all', 'mod.espwebmedia.customName': 'mod.name',
    'mod.espwebmedia.pause': 'log.pause', 'mod.espwebmedia.s.adr': 'net.addresses',
    'mod.espwebmedia.s.ch': 'mod.channels', 'mod.espwebmedia.search': 'net.scan',
  },
  texts: {
    it: {
      'mod.espwebmedia.radio': 'Radio',
      'mod.espwebmedia.scan': 'Scansione della lista in vista: {n} secondi per stazione, finché ti fermi',
      'mod.espwebmedia.look': 'Aspetto e colore delle luci',
      'mod.espwebmedia.mem': 'Memoria {n}: i primi dieci preferiti. Una vuota prende la stazione che suona.',
      'mod.espwebmedia.eqNo': 'Questo suono non si lascia leggere dalla pagina: suona, ma senza equalizzatore, spettro e livelli.',
      'cmd.mod.espwebmedia.favs': 'Le stazioni preferite, una pagina alla volta',
      'cmd.mod.espwebmedia.fav.set': 'Una stazione preferita, nuova o cambiata: nome, indirizzo, categoria, logo, info',
      'cmd.mod.espwebmedia.fav.remove': 'Toglie una stazione dai preferiti', 'cmd.mod.espwebmedia.cat.rename': 'Dà un altro nome a una categoria dei preferiti, o la toglie',
      'mod.espwebmedia.scanFav': 'Scansione dei soli preferiti: {n} secondi per stazione, finché ti fermi',
      'mod.espwebmedia.lk.0': 'Autoradio', 'mod.espwebmedia.lk.1': 'Amplificatore', 'mod.espwebmedia.lk.2': 'Neon', 'mod.espwebmedia.lk.3': 'Hi-fi argento',
      'mod.espwebmedia.lk.4': 'Radio d\'epoca', 'mod.espwebmedia.lk.5': 'Boombox', 'mod.espwebmedia.lk.6': 'Minimal',
      'mod.espwebmedia.tint': 'Colore delle luci',
      'mod.espwebmedia.tintHue': 'Un altro colore',
      'mod.espwebmedia.ppick2': 'Musica di casa, podcast, i tuoi indirizzi, i file di questo dispositivo',
      'mod.espwebmedia.ps.play': 'IN ASCOLTO', 'mod.espwebmedia.ps.wait': 'CARICO', 'mod.espwebmedia.ps.pause': 'PAUSA', 'mod.espwebmedia.ps.stop': 'FERMO',
      'mod.espwebmedia.ps.err': 'NON SUONA',
      'mod.espwebmedia.e.pdown': 'Non si riesce ad ascoltarlo: l\'indirizzo non risponde, o il formato non è di questo browser.',
      'mod.espwebmedia.e.phttp': 'È in http: da questa pagina sicura non si può ascoltare, dalla scheda in casa sì.',
      'mod.espwebmedia.b.shuf': 'CASUALE', 'mod.espwebmedia.b.rep': 'RIPETI', 'mod.espwebmedia.seek': 'Posizione',
      'mod.espwebmedia.pprev': 'Precedente', 'mod.espwebmedia.pnext': 'Successivo', 'mod.espwebmedia.pplay': 'Ascolta',
      'mod.espwebmedia.pstop': 'Ferma', 'mod.espwebmedia.back': 'Indietro di 15 secondi', 'mod.espwebmedia.fwd': 'Avanti di 30 secondi',
      'mod.espwebmedia.shuf': 'Ordine casuale', 'mod.espwebmedia.rep': 'Ripeti: tutta la coda, poi lo stesso brano', 'mod.espwebmedia.rate': 'Velocità di ascolto',
      'mod.espwebmedia.s.loc': 'Questo dispositivo',
      'mod.espwebmedia.find': 'Cerca di nuovo i server', 'mod.espwebmedia.finding': 'Cerco i server multimediali della rete…', 'mod.espwebmedia.reading': 'Leggo…',
      'mod.espwebmedia.noSrv': 'Nessun server multimediale trovato in questa rete.', 'mod.espwebmedia.noAdr': 'Nessun indirizzo ancora: aggiungine uno con il +.',
      'mod.espwebmedia.noPod': 'Nessun podcast tenuto: cercane uno e tocca la stella.', 'mod.espwebmedia.noLoc': 'Scegli i file o una cartella da ascoltare.',
      'mod.espwebmedia.empty': 'Qui non c\'è niente da ascoltare.', 'mod.espwebmedia.podNone': 'Nessun podcast trovato.',
      'mod.espwebmedia.playAll': 'Ascolta tutto', 'mod.espwebmedia.addAdr': 'Nuovo indirizzo',
      'mod.espwebmedia.adrUrl': 'Indirizzo (http…): cartella web, playlist, feed, flusso', 'mod.espwebmedia.kept': 'Tenuto sulla scheda',
      'mod.espwebmedia.keep': 'Tieni sulla scheda', 'mod.espwebmedia.dropAdr': 'Togli', 'mod.espwebmedia.long': 'Indirizzo troppo lungo: la scheda ne tiene fino a 179 caratteri.',
      'mod.espwebmedia.files': 'FILE', 'mod.espwebmedia.folder': 'CARTELLA',
      'mod.espwebmedia.n.timeout': 'Non risponde.', 'mod.espwebmedia.n.not_found': 'Non c\'è: l\'indirizzo o la cartella non esistono più.',
      'mod.espwebmedia.n.denied': 'Non si entra: serve un accesso, o la scheda non è in rete. Il lettore non entra dove serve una password.',
      'mod.espwebmedia.n.busy': 'La scheda sta leggendo altro: riprova tra un momento.', 'mod.espwebmedia.n.unsupported': 'Un indirizzo https, che questa scheda non raggiunge.',
      'mod.espwebmedia.n.invalid': 'Indirizzo non valido o troppo lungo.', 'mod.espwebmedia.n.no_mem': 'La scheda non ha memoria libera adesso: riprova.',
      'mod.espwebmedia.n.io': 'Lettura non riuscita.',
      'mod.espwebmedia.cloudNote': 'Sei nella console remota: i server e le cartelle della rete di casa si ascoltano dalla pagina della scheda, in casa. Da qui: podcast, indirizzi https e i file di questo dispositivo.',
      'mod.espwebmedia.phelp': 'Nelle impostazioni: la chiave di Spotify (Client ID) e la pagina del suo accesso.',
      'mod.espwebmedia.lk.7': 'Jukebox', 'mod.espwebmedia.lk.8': 'Radiosveglia', 'mod.espwebmedia.lk.9': 'Walkman', 'mod.espwebmedia.lk.10': 'Visualizzatore',
      'mod.espwebmedia.tune': 'Sintonia: a sinistra la stazione precedente, a destra la successiva', 'mod.espwebmedia.b.tune': 'SINTONIA',
      'mod.espwebmedia.noGroup': 'Senza gruppo',
      'mod.espwebmedia.f.pod': 'Nome del podcast', 'mod.espwebmedia.f.spo': 'Brano o playlist', 'mod.espwebmedia.f.ch': 'Nome del canale',
      'mod.espwebmedia.tvUrl': 'Indirizzo (http…)', 'mod.espwebmedia.noCh': 'Nessuna lista tua: aggiungine una con il +, o apri una di quelle pronte qui sotto.',
      'mod.espwebmedia.noCam': 'Niente ancora: aggiungi una telecamera o un flusso con il +.',
      'mod.espwebmedia.sp.id': 'Spotify chiede una chiave tua (gratuita, con un abbonamento Premium). Su developer.spotify.com crea una app, scegli «Web API» e come Redirect URI scrivi {url}. Poi copia il suo Client ID nelle impostazioni di questo modulo.',
      'mod.espwebmedia.sp.in': 'Accedi a Spotify: si apre la sua pagina, poi torni qui. La scheda tiene l\'accesso, lo stesso da ogni dispositivo.',
      'mod.espwebmedia.sp.go': 'ACCEDI A SPOTIFY', 'mod.espwebmedia.sp.code': 'Codice di accesso', 'mod.espwebmedia.sp.out': 'Esci da Spotify',
      'mod.espwebmedia.sp.none': 'Nessun dispositivo Spotify acceso: apri Spotify sul telefono, sul PC o su una cassa.',
      'mod.espwebmedia.n.spdev': 'Nessun dispositivo Spotify attivo: apri Spotify dove vuoi ascoltare e scegli quel dispositivo qui sotto.',
      'mod.espwebmedia.n.spout': 'L\'accesso a Spotify non vale più: rifallo.',
      'mod.espwebmedia.n.spprem': 'Spotify rifiuta: l\'account che ha creato l\'app su developer.spotify.com deve avere Premium. Se Premium è su un altro account, crea l\'app con quello e scrivi il nuovo Client ID nelle impostazioni. Se l\'hai appena attivato, Spotify può metterci qualche ora.',
      'mod.espwebmedia.n.spuser': 'Spotify non conosce questo account per la tua app: su developer.spotify.com, nella app, apri User Management e aggiungi l\'email di questo account (fino a 5).',
      'mod.espwebmedia.tv.pick': 'Scegli un canale, una telecamera o un video', 'mod.espwebmedia.tv.no': 'NESSUN SEGNALE',
      'mod.espwebmedia.tv.wait': 'SINTONIA', 'mod.espwebmedia.tv.play': 'IN ONDA', 'mod.espwebmedia.tv.err': 'ERRORE', 'mod.espwebmedia.tv.stop': '',
      'mod.espwebmedia.tv.e.down': 'Non risponde, o non lascia entrare questa pagina.', 'mod.espwebmedia.tv.e.fmt': 'Un formato che questo browser non sa mostrare.',
      'mod.espwebmedia.tv.e.http': 'È in http: da questa pagina sicura non si vede, dalla scheda in casa sì.',
      'mod.espwebmedia.tv.e.lib': 'Serve un lettore da scaricare da Internet, e non è arrivato.', 'mod.espwebmedia.tv.e.': '',
      'mod.espwebmedia.tv.e.rtsp': 'Un indirizzo che non è http (RTSP, UDP, RTMP): nessun browser lo legge. Va convertito in HLS o MP4, per esempio con go2rtc o MediaMTX.',
      'mod.espwebmedia.tv.e.auth': 'Chiede nome e password, e una pagina non li può dare: da qui non si vede. Per una telecamera o un registratore serve un convertitore che entri al posto suo.',
      'mod.espwebmedia.tv.e.alone': 'Questa pagina non si lascia mostrare dentro un\'altra: si apre solo al suo indirizzo.',
      'mod.espwebmedia.tv.prev': 'Canale precedente', 'mod.espwebmedia.tv.next': 'Canale successivo', 'mod.espwebmedia.tv.off': 'Spegni',
      'mod.espwebmedia.tv.full': 'Schermo intero', 'mod.espwebmedia.tv.mos': 'Tutte insieme',
      'mod.espwebmedia.tv.help': 'Nelle impostazioni: i secondi tra una foto e l\'altra delle telecamere (ora {sec}); la prova dei canali, se parte da sola e per quante ore vale (ora {h}).',
      'mod.espwebmedia.camSec': 'Telecamere a foto: secondi tra una foto e l\'altra',
      'mod.espwebmedia.tvLive': 'TV: prova da sola i canali del gruppo aperto e nasconde gli spenti',
      'mod.espwebmedia.tvLiveH': 'TV: ore per cui vale la prova di un canale',
      'mod.espwebmedia.tv.ready': 'Liste pronte, tenute da altri sul web: un tocco le apre, la stella le tiene tra le tue.',
      'mod.espwebmedia.tv.try': 'Provo i canali: {n} di {of}', 'mod.espwebmedia.tv.lv': '{on} accesi, {off} spenti, {q} che rispondono ma non si lasciano provare',
      'mod.espwebmedia.tv.all': 'Vedi spenti', 'mod.espwebmedia.tv.again': 'Prova di nuovo i canali',
      'mod.espwebmedia.tv.geo': 'solo dal suo paese', 'mod.espwebmedia.tv.part': 'non sempre in onda',
      'mod.espwebmedia.rd.it': 'Italia', 'mod.espwebmedia.rd.news': 'Notizie', 'mod.espwebmedia.rd.movies': 'Film', 'mod.espwebmedia.rd.music': 'Musica',
      'mod.espwebmedia.rd.sports': 'Sport', 'mod.espwebmedia.rd.kids': 'Bambini', 'mod.espwebmedia.rd.documentary': 'Documentari',
      'mod.espwebmedia.sp.how': 'Come collegare Spotify', 'mod.espwebmedia.sp.s1': 'Serve un abbonamento Spotify Premium.',
      'mod.espwebmedia.sp.s2': 'Apri developer.spotify.com, entra con l\'account che ha Premium e crea una app (Create app).',
      'mod.espwebmedia.sp.s3': 'Nella app, come Redirect URI scrivi {url} e tra le API scegli «Web API».',
      'mod.espwebmedia.sp.s4': 'Copia il Client ID della app nelle impostazioni di questo modulo, alla voce «Spotify: Client ID», e salva.',
      'mod.espwebmedia.sp.s5': 'Torna qui e tocca «Accedi a Spotify»: si apre la pagina di Spotify, accetti e torni qui da solo.',
      'mod.espwebmedia.sp.s6': 'Apri Spotify sul telefono, sul PC o su una cassa: da qui lo comandi.',
      'mod.espwebmedia.rd.lands': 'Tutti i paesi', 'mod.espwebmedia.rd.series': 'Serie', 'mod.espwebmedia.rd.entertainment': 'Intrattenimento',
      'mod.espwebmedia.rd.animation': 'Animazione', 'mod.espwebmedia.rd.science': 'Scienza', 'mod.espwebmedia.rd.culture': 'Cultura',
      'mod.espwebmedia.rd.cooking': 'Cucina', 'mod.espwebmedia.rd.travel': 'Viaggi', 'mod.espwebmedia.rd.lifestyle': 'Stili di vita',
      'mod.espwebmedia.rd.comedy': 'Commedia', 'mod.espwebmedia.rd.classic': 'Classici', 'mod.espwebmedia.rd.weather': 'Meteo',
      'mod.espwebmedia.spotifyId': 'Spotify: Client ID della tua app (developer.spotify.com; vuoto: Spotify non si usa)',
      'mod.espwebmedia.spotifyBack': 'Spotify: pagina https per l\'accesso (è la Redirect URI da scrivere nella tua app)',
      'cmd.mod.espwebmedia.spot.set': 'Tiene l\'accesso a Spotify fatto sulla sua pagina', 'cmd.mod.espwebmedia.spot.out': 'Dimentica l\'accesso a Spotify',
      'cmd.mod.espwebmedia.spot.token': 'Un lasciapassare per Spotify, valido almeno qualche minuto',
      'cmd.mod.espwebmedia.places': 'Gli indirizzi tenuti per il lettore, una pagina alla volta',
      'cmd.mod.espwebmedia.place.set': 'Un indirizzo per il lettore, nuovo o cambiato: un podcast, una cartella, una playlist',
      'cmd.mod.espwebmedia.place.remove': 'Toglie un indirizzo del lettore', 'cmd.mod.espwebmedia.net.find': 'Cerca i server multimediali della rete',
      'cmd.mod.espwebmedia.net.at': 'L\'indirizzo che net.open chiede quando non ne riceve uno',
      'cmd.mod.espwebmedia.net.open': 'Legge una cartella di un server multimediale, una cartella web, un podcast, una playlist',
      'cmd.mod.espwebmedia.net.result': 'Che cosa ha trovato l\'ultima ricerca o lettura',
      // The names of commands and arguments, for who shows them without the page (F30).
      'mod.espwebmedia.token': 'Accesso a Spotify',
      'mod.espwebmedia.net.find': 'Cerca i server multimediali',
      'mod.espwebmedia.net.open': 'Apri un indirizzo multimediale',
      'mod.espwebmedia.place.remove': 'Dimentica un indirizzo del lettore',
      'mod.espwebmedia.place.set': 'Salva un indirizzo del lettore',
      'mod.espwebmedia.places': 'Gli indirizzi del lettore',
      'mod.espwebmedia.spot.out': 'Dimentica l\'accesso a Spotify',
      'mod.espwebmedia.spot.set': 'Tieni l\'accesso a Spotify',
      'mod.espwebmedia.kind': 'Tipo',
    },
    en: {
      'mod.espwebmedia.radio': 'Radio',
      'mod.espwebmedia.scan': 'Scan of the list in sight: {n} seconds a station, until you stop',
      'mod.espwebmedia.look': 'Look and colour of the lights',
      'mod.espwebmedia.mem': 'Memory {n}: the first ten favourites. An empty one takes the station on air.',
      'mod.espwebmedia.eqNo': 'This sound does not let the page read it: it plays, without equalizer, spectrum and levels.',
      'mod.espwebmedia.scanFav': 'Scan of the favourites only: {n} seconds a station, until you stop',
      'mod.espwebmedia.lk.0': 'Car stereo', 'mod.espwebmedia.lk.1': 'Amplifier', 'mod.espwebmedia.lk.2': 'Neon', 'mod.espwebmedia.lk.3': 'Silver hi-fi',
      'mod.espwebmedia.lk.4': 'Vintage radio', 'mod.espwebmedia.lk.5': 'Boombox', 'mod.espwebmedia.lk.6': 'Minimal',
      'mod.espwebmedia.tint': 'Colour of the lights',
      'mod.espwebmedia.tintHue': 'Another colour',
      'mod.espwebmedia.ppick2': 'The music of the house, podcasts, your addresses, the files of this device',
      'mod.espwebmedia.ps.play': 'PLAYING', 'mod.espwebmedia.ps.wait': 'LOADING', 'mod.espwebmedia.ps.pause': 'PAUSED', 'mod.espwebmedia.ps.stop': 'STOPPED',
      'mod.espwebmedia.ps.err': 'NO SOUND',
      'mod.espwebmedia.e.pdown': 'It cannot be played: the address does not answer, or this browser does not play its format.',
      'mod.espwebmedia.e.phttp': 'It is in http: this secure page cannot play it, the device at home can.',
      'mod.espwebmedia.b.shuf': 'SHUFFLE', 'mod.espwebmedia.b.rep': 'REPEAT', 'mod.espwebmedia.seek': 'Position',
      'mod.espwebmedia.pprev': 'Before', 'mod.espwebmedia.pnext': 'Next', 'mod.espwebmedia.pplay': 'Play',
      'mod.espwebmedia.pstop': 'Stop', 'mod.espwebmedia.back': 'Back 15 seconds', 'mod.espwebmedia.fwd': 'Forward 30 seconds',
      'mod.espwebmedia.shuf': 'Random order', 'mod.espwebmedia.rep': 'Repeat: the whole queue, then the same one', 'mod.espwebmedia.rate': 'Speed',
      'mod.espwebmedia.s.loc': 'This device',
      'mod.espwebmedia.find': 'Look for the servers again', 'mod.espwebmedia.finding': 'Looking for the media servers of the network…', 'mod.espwebmedia.reading': 'Reading…',
      'mod.espwebmedia.noSrv': 'No media server found in this network.', 'mod.espwebmedia.noAdr': 'No address yet: add one with the +.',
      'mod.espwebmedia.noPod': 'No podcast kept: look for one and tap its star.', 'mod.espwebmedia.noLoc': 'Choose the files or a folder to listen to.',
      'mod.espwebmedia.empty': 'Nothing to listen to here.', 'mod.espwebmedia.podNone': 'No podcast found.',
      'mod.espwebmedia.playAll': 'Play all', 'mod.espwebmedia.addAdr': 'New address',
      'mod.espwebmedia.adrUrl': 'Address (http…): web folder, playlist, feed, stream', 'mod.espwebmedia.kept': 'Kept on the device',
      'mod.espwebmedia.keep': 'Keep on the device', 'mod.espwebmedia.dropAdr': 'Remove', 'mod.espwebmedia.long': 'The address is too long: the device keeps up to 179 characters.',
      'mod.espwebmedia.files': 'FILES', 'mod.espwebmedia.folder': 'FOLDER',
      'mod.espwebmedia.n.timeout': 'No answer.', 'mod.espwebmedia.n.not_found': 'Not there: the address or the folder is no more.',
      'mod.espwebmedia.n.denied': 'No way in: it asks for a login, or the device is not on a network. The player does not enter where a password is needed.',
      'mod.espwebmedia.n.busy': 'The device is reading something else: try again in a moment.', 'mod.espwebmedia.n.unsupported': 'An https address, which this device does not reach.',
      'mod.espwebmedia.n.invalid': 'Not a valid address, or too long.', 'mod.espwebmedia.n.no_mem': 'The device has no free memory now: try again.',
      'mod.espwebmedia.n.io': 'The reading failed.',
      'mod.espwebmedia.cloudNote': 'You are in the remote console: the servers and the folders of the network of the house are listened to from the page of the device, at home. From here: podcasts, https addresses and the files of this device.',
      'mod.espwebmedia.phelp': 'In the settings: the key of Spotify (Client ID) and the page of its login.',
      'mod.espwebmedia.lk.7': 'Jukebox', 'mod.espwebmedia.lk.8': 'Clock radio', 'mod.espwebmedia.lk.9': 'Walkman', 'mod.espwebmedia.lk.10': 'Visualizer',
      'mod.espwebmedia.tune': 'Tuning: the station before on the left, the next on the right', 'mod.espwebmedia.b.tune': 'TUNING',
      'mod.espwebmedia.noGroup': 'No group',
      'mod.espwebmedia.f.pod': 'Name of the podcast', 'mod.espwebmedia.f.spo': 'Track or playlist', 'mod.espwebmedia.f.ch': 'Name of the channel',
      'mod.espwebmedia.tvUrl': 'Address (http…)', 'mod.espwebmedia.noCh': 'No list of yours: add one with the +, or open one of the ready ones below.',
      'mod.espwebmedia.noCam': 'Nothing yet: add a camera or a stream with the +.',
      'mod.espwebmedia.sp.id': 'Spotify asks for a key of yours (free, with a Premium subscription). At developer.spotify.com create an app, choose "Web API" and write {url} as its Redirect URI. Then copy its Client ID into the settings of this module.',
      'mod.espwebmedia.sp.in': 'Log in to Spotify: its page opens, then you come back here. The device keeps the login, the same from everywhere.',
      'mod.espwebmedia.sp.go': 'LOG IN TO SPOTIFY', 'mod.espwebmedia.sp.code': 'Login code', 'mod.espwebmedia.sp.out': 'Log out of Spotify',
      'mod.espwebmedia.sp.none': 'No Spotify device is on: open Spotify on the phone, on the PC or on a speaker.',
      'mod.espwebmedia.n.spdev': 'No active Spotify device: open Spotify where you want to listen and choose that device below.',
      'mod.espwebmedia.n.spout': 'The login to Spotify is no longer good: make it again.',
      'mod.espwebmedia.n.spprem': 'Spotify refuses: the account that made the app at developer.spotify.com must have Premium. If Premium is on another account, make the app with that one and write the new Client ID in the settings. If you have just subscribed, Spotify can take a few hours.',
      'mod.espwebmedia.n.spuser': 'Spotify does not know this account for your app: at developer.spotify.com, in the app, open User Management and add the email of this account (up to 5).',
      'mod.espwebmedia.tv.pick': 'Choose a channel, a camera or a video', 'mod.espwebmedia.tv.no': 'NO SIGNAL',
      'mod.espwebmedia.tv.wait': 'TUNING', 'mod.espwebmedia.tv.play': 'ON AIR', 'mod.espwebmedia.tv.err': 'ERROR', 'mod.espwebmedia.tv.stop': '',
      'mod.espwebmedia.tv.e.down': 'It does not answer, or does not let this page in.', 'mod.espwebmedia.tv.e.fmt': 'A format this browser cannot show.',
      'mod.espwebmedia.tv.e.http': 'It is in http: this secure page cannot show it, the device at home can.',
      'mod.espwebmedia.tv.e.lib': 'It needs a player downloaded from the Internet, and that did not arrive.', 'mod.espwebmedia.tv.e.': '',
      'mod.espwebmedia.tv.e.rtsp': 'An address that is not http (RTSP, UDP, RTMP): no browser plays it. It has to be converted to HLS or MP4, with go2rtc or MediaMTX for one.',
      'mod.espwebmedia.tv.e.auth': 'It asks for a name and a password, and a page cannot give them: it does not show from here. A camera or a recorder needs a converter that logs in for it.',
      'mod.espwebmedia.tv.e.alone': 'This page does not let itself be shown inside another: it opens at its own address only.',
      'mod.espwebmedia.tv.prev': 'Channel before', 'mod.espwebmedia.tv.next': 'Next channel', 'mod.espwebmedia.tv.off': 'Switch off',
      'mod.espwebmedia.tv.full': 'Full screen', 'mod.espwebmedia.tv.mos': 'All together',
      'mod.espwebmedia.tv.help': 'In the settings: the seconds between two pictures of a camera (now {sec}); the proof of the channels, whether it starts by itself and how many hours it is good for (now {h}).',
      'mod.espwebmedia.camSec': 'Cameras that give pictures: seconds between two of them',
      'mod.espwebmedia.tvLive': 'TV: proves by itself the channels of the group in sight and hides the ones off',
      'mod.espwebmedia.tvLiveH': 'TV: hours the proof of a channel is good for',
      'mod.espwebmedia.tv.ready': 'Ready lists, kept by others on the web: a tap opens one, the star keeps it among yours.',
      'mod.espwebmedia.tv.try': 'Proving the channels: {n} of {of}', 'mod.espwebmedia.tv.lv': '{on} on, {off} off, {q} that answer but do not let themselves be proved',
      'mod.espwebmedia.tv.all': 'Show off', 'mod.espwebmedia.tv.again': 'Prove the channels again',
      'mod.espwebmedia.tv.geo': 'from its country only', 'mod.espwebmedia.tv.part': 'not always on air',
      'mod.espwebmedia.rd.it': 'Italy', 'mod.espwebmedia.rd.news': 'News', 'mod.espwebmedia.rd.movies': 'Movies', 'mod.espwebmedia.rd.music': 'Music',
      'mod.espwebmedia.rd.sports': 'Sports', 'mod.espwebmedia.rd.kids': 'Kids', 'mod.espwebmedia.rd.documentary': 'Documentaries',
      'mod.espwebmedia.sp.how': 'How to connect Spotify', 'mod.espwebmedia.sp.s1': 'A Spotify Premium subscription is needed.',
      'mod.espwebmedia.sp.s2': 'Open developer.spotify.com, log in with the account that has Premium and create an app (Create app).',
      'mod.espwebmedia.sp.s3': 'In the app, write {url} as the Redirect URI and choose "Web API" among the APIs.',
      'mod.espwebmedia.sp.s4': 'Copy the Client ID of the app into the settings of this module, at "Spotify: Client ID", and save.',
      'mod.espwebmedia.sp.s5': 'Come back here and tap "Log in to Spotify": the page of Spotify opens, you accept and you are brought back here.',
      'mod.espwebmedia.sp.s6': 'Open Spotify on the phone, on the PC or on a speaker: from here you drive it.',
      'mod.espwebmedia.rd.lands': 'All countries', 'mod.espwebmedia.rd.series': 'Series', 'mod.espwebmedia.rd.entertainment': 'Entertainment',
      'mod.espwebmedia.rd.animation': 'Animation', 'mod.espwebmedia.rd.science': 'Science', 'mod.espwebmedia.rd.culture': 'Culture',
      'mod.espwebmedia.rd.cooking': 'Cooking', 'mod.espwebmedia.rd.travel': 'Travel', 'mod.espwebmedia.rd.lifestyle': 'Lifestyle',
      'mod.espwebmedia.rd.comedy': 'Comedy', 'mod.espwebmedia.rd.classic': 'Classics', 'mod.espwebmedia.rd.weather': 'Weather',
      'mod.espwebmedia.spotifyId': 'Spotify: Client ID of your app (developer.spotify.com; empty: Spotify is not used)',
      'mod.espwebmedia.spotifyBack': 'Spotify: https page for the login (the Redirect URI to write in your app)',
      // The names of commands and arguments, for who shows them without the page (F30).
      'mod.espwebmedia.token': 'Login to Spotify',
      'mod.espwebmedia.net.find': 'Find the media servers',
      'mod.espwebmedia.net.open': 'Open a media address',
      'mod.espwebmedia.place.remove': 'Forget an address of the player',
      'mod.espwebmedia.place.set': 'Save an address of the player',
      'mod.espwebmedia.places': 'The addresses of the player',
      'mod.espwebmedia.spot.out': 'Forget the login to Spotify',
      'mod.espwebmedia.spot.set': 'Keep the login to Spotify',
      'mod.espwebmedia.kind': 'Kind',
    },
  },
  tabs: [
    { id: 'home', icon: 'monitor-smartphone', label: 'mod.espwebmedia.tvtab', view: Tv },
    { id: 'player', icon: 'rk-music', label: 'mod.espwebmedia.player', view: Player },
    { id: 'radio', icon: 'radio', label: 'mod.espwebmedia.radio', view: Radio },
  ],
};
