/** Fifteen experiments with the look of the game. Pictures only: nothing here is in the game. See draw.mjs. */
const btns = (a = '', b = '') => `<div class="play"><b class="btn one">${a}One phone</b><b class="btn two">${b}Online</b></div>`;
const cells = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

export const looks = ({ art, face, icon }) => [
  {
    id: 'color', name: 'Hunzle', look: 'One big color', cat: 'dogs', face: face('gaze', 'Ann'),
    fonts: { D: 'bricolage-grotesque', B: 'bricolage-grotesque' },
    css: `.s{background:#ff6a2b;color:#2a0b3f}.logo{font:800 30px D;letter-spacing:-.04em}
    .top{display:flex;align-items:center;gap:22px;padding:22px 24px}.top span{margin-left:auto;font:700 17px B}.top span+span{margin:0}
    .big{position:absolute;left:24px;bottom:204px;font:800 124px/.8 D;letter-spacing:-.075em}
    .f{position:absolute;left:34px;top:84px;width:330px}.f svg{width:330px;height:330px}
    .next{position:absolute;right:0;top:96px;bottom:204px;width:22px;background:#3d5bff;border-radius:22px 0 0 22px}
    .play{position:absolute;left:24px;right:24px;bottom:30px;display:grid;gap:10px}.btn{height:70px;border-radius:35px;font:700 24px B}
    .one{background:#2a0b3f;color:#fff}.two{box-shadow:inset 0 0 0 3px #2a0b3f}
    .turn header svg{width:104px;height:104px;margin:-14px 0 -14px -14px}.turn h1{font:800 50px/1 D;letter-spacing:-.05em}.turn .c{background:#ff8450;border-radius:16px;font:700 17px/19px B}.c.out{background:none;opacity:.5;text-decoration:line-through 3px}
    .end{background:#2a0b3f;color:#fff}.guess{box-shadow:inset 0 0 0 3px #2a0b3f}`,
    home: () => `<div class="top"><b class="logo">hunzle</b><span>See all</span><span>Rules</span></div><div class="f">${face('gaze', 'Ann')}</div><div class="big">Dog<br>breeds</div><i class="next"></i>${btns()}`,
  },
  {
    id: 'quilt', name: 'Mumzle', look: 'Patchwork', cat: 'birds', face: face('cameo', 'Priya'),
    fonts: { D: 'chango', B: 'rubik' },
    css: `.s{background:#163f45;color:#f6ead6}.q{display:grid;grid-template-columns:repeat(3,130px)}.q>*{width:130px;height:130px;display:block}.q svg{width:130px;height:130px;display:block}
    .q .w{grid-column:span 3;width:auto;height:112px;background:#e9b23d;color:#163f45;font:400 68px/112px D;text-align:center}
    .q .a{background:#d98fb0;display:grid;place-items:center}.q .a svg{width:96px;height:96px}.q .b{background:#f6ead6}
    .cat{display:flex;align-items:center;padding:24px 20px 0;font:400 40px D}.cat small{margin-left:auto;font:700 17px B;border-bottom:3px solid #e9b23d}
    .play{display:grid;grid-template-columns:1fr 1fr;gap:0;position:absolute;left:0;right:0;bottom:0}.btn{height:92px;font:700 22px B}.one{background:#b8423a;color:#fff}.two{background:#f6ead6;color:#163f45}
    .turn{padding:0!important;gap:0!important}.turn header{padding:14px 18px;background:#e9b23d;color:#163f45}.turn header svg{width:80px;height:80px}.turn h1{font:400 34px D}.tip{padding:12px 18px}
    .board{gap:0!important}.c{font:700 16px/19px B;background:#f6ead6;color:#163f45}.c:nth-child(3n+2){background:#efc9b8}.c:nth-child(6n+4),.c:nth-child(6n){background:#c9dccb}.c:nth-child(6n+5){background:#f6ead6}
    .c.out{background:repeating-linear-gradient(45deg,#1d525a 0 8px,#163f45 8px 16px)!important;color:#7fa3a3}.turn footer{gap:0!important}.end{background:#b8423a;color:#fff}.guess{background:#d98fb0;color:#163f45}`,
    home: () => `<div class="q">${face('patchwork', 'a1')}<div class="a">${face('cameo', 'Bo')}</div>${face('patchwork', 'Mo')}<div class="w">Mumzle</div>${face('patchwork', 'Priya')}${face('patchwork', 'q7')}<div class="a b">${face('cameo', 'Ann')}</div><div class="a" style="background:#6aa6a0">${face('cameo', 'Mo')}</div>${face('patchwork', 'zz')}${face('patchwork', 'Bo')}${face('patchwork', 'Ann')}<div class="a" style="background:#b8423a">${face('cameo', 'q')}</div>${face('patchwork', 'k3')}</div><div class="cat">Birds<small>See all 40</small></div>${btns()}`,
  },
  {
    id: 'sea', name: 'Guezillion', look: 'Deep sea', cat: 'sea', face: `<img src="${art('fish_red')}">`,
    fonts: { D: 'bagel-fat-one', B: 'fredoka' },
    css: `.s{background:linear-gradient(#7fe3e0,#2aa7c9 34%,#12609c 72%,#0d3f7a);color:#fff}.s:before{content:"";position:absolute;inset:0;background:conic-gradient(from 160deg at 50% -8%,#fff0 0 4deg,#ffffff38 6deg 10deg,#fff0 12deg 18deg,#ffffff2e 20deg 23deg,#fff0 26deg 31deg,#ffffff30 33deg 37deg,#fff0 40deg)}
    img{position:absolute}.logo{position:absolute;top:64px;left:0;right:0;text-align:center;font:400 67px D;letter-spacing:-.02em;text-shadow:0 5px 0 #0f5f9088}
    .port{position:absolute;left:67px;top:186px;width:256px;height:256px;border-radius:50%;background:radial-gradient(circle at 35% 25%,#c9fbff,#48c2dd 55%,#2487b5);box-shadow:0 0 0 14px #f4a63a,0 0 0 20px #b86b14,0 14px 0 18px #0b335f66}
    .port img{width:128px;left:64px;top:52px}.port b{position:absolute;left:0;right:0;bottom:36px;text-align:center;font:400 29px D;color:#0b3f6d}
    .play{position:absolute;left:20px;right:20px;bottom:36px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.btn{height:78px;border-radius:39px;font:600 23px B;background:radial-gradient(ellipse at 50% 0,#ffe9a6,#ffc233 60%);color:#6b3500;box-shadow:0 6px 0 #a95f0e,inset 0 4px 0 #fff9}.two{background:radial-gradient(ellipse at 50% 0,#ffc0c9,#ff6f7f 60%);color:#5c0a1c;box-shadow:0 6px 0 #a52a3f,inset 0 4px 0 #fff9}
    .all{position:absolute;top:478px;left:0;right:0;text-align:center;font:600 19px B}
    .turn img{position:static}.turn header img{width:78px;transform:scaleX(-1)}.turn h1{font:400 38px/40px D}.c{border-radius:26px;background:radial-gradient(ellipse at 40% 0,#fff,#d3f6fb 80%);color:#0b3f6d;font:600 17px/19px B;box-shadow:inset 0 -5px 0 #8fdcea}.c.out{background:#0d3f7a55;box-shadow:inset 0 0 0 2px #ffffff40;color:#c4e6f5}.guess{background:#ffffff2e;color:#fff;box-shadow:inset 0 0 0 3px #fff8}`,
    home: () => `<img src="${art('background_seaweed_a')}" style="left:-8px;bottom:120px;width:150px;opacity:.28"><img src="${art('background_seaweed_g')}" style="right:4px;bottom:120px;width:170px;opacity:.28"><img src="${art('background_rock_a')}" style="left:130px;bottom:120px;width:160px;opacity:.25">
      <div class="logo">Guezillion</div><div class="port"><img src="${art('fish_blue')}"><b>Sea life</b></div><div class="all">Swipe, or see all 40</div>
      <img src="${art('bubble_c')}" style="left:18px;top:200px;width:44px"><img src="${art('bubble_c')}" style="right:20px;top:150px;width:28px"><img src="${art('bubble_c')}" style="right:14px;top:420px;width:52px">
      <img src="${art('fish_orange')}" style="left:-22px;top:512px;width:118px"><img src="${art('fish_pink')}" style="right:26px;top:520px;width:86px;transform:scaleX(-1)"><img src="${art('fish_brown')}" style="right:92px;top:560px;width:100px;transform:scaleX(-1)">
      <img src="${art('seaweed_pink_a')}" style="left:10px;bottom:136px;width:100px"><img src="${art('seaweed_green_a')}" style="right:4px;bottom:136px;width:110px"><img src="${art('seaweed_orange_b')}" style="left:120px;bottom:130px;width:74px"><img src="${art('rock_a')}" style="right:100px;bottom:130px;width:92px">
      ${cells(4, (i) => `<img src="${art('terrain_sand_top_b')}" style="left:${i * 109}px;bottom:36px;width:110px"><img src="${art(i === 2 ? 'terrain_sand_d' : 'terrain_sand_a')}" style="left:${i * 109}px;bottom:-73px;width:110px">`)}${btns()}`,
  },
  {
    id: 'dungeon', name: 'Guezzo', look: 'Pixel dungeon', cat: 'myths', face: `<img src="${art('tile_0084')}">`,
    fonts: { D: 'pixelify-sans', B: 'pixelify-sans' },
    css: `.s{background:#3f2a3c;color:#ffe7c2;image-rendering:pixelated}.s:before{content:"";position:absolute;inset:0;background:linear-gradient(#5a3d50 4px,#0000 4px) 0 0/100% 40px,linear-gradient(90deg,#5a3d50 4px,#0000 4px) 0 0/80px 80px,linear-gradient(90deg,#5a3d50 4px,#0000 4px) 40px 40px/80px 80px;opacity:.55;-webkit-mask:repeating-linear-gradient(#000 0 40px,#000 40px 80px)}
    .s:after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,#ffb45055,#1b0f1ccc 72%);pointer-events:none}.s>*{z-index:1}img{image-rendering:pixelated;position:absolute}
    .logo{position:absolute;top:56px;left:0;right:0;text-align:center;font:400 96px D;color:#ffc45e;text-shadow:0 6px 0 #b8552f,0 12px 0 #2a1626}
    .sub{position:absolute;top:172px;left:0;right:0;text-align:center;font:400 21px B}
    .chest{left:107px;top:328px;width:176px}.say{position:absolute;left:44px;right:44px;top:226px;height:80px;background:#ffe7c2;color:#3f2a3c;display:grid;place-items:center;font:400 30px D;box-shadow:0 -6px #ffe7c2,0 6px #ffe7c2,-6px 0 #ffe7c2,6px 0 #ffe7c2,0 12px #2a1626}
    .arr{position:absolute;top:396px;font:400 50px D;color:#ffc45e}
    .play{position:absolute;left:30px;right:30px;bottom:40px;display:grid;gap:22px}.btn{height:62px;font:400 28px B;background:#4fd08f;color:#12362a;box-shadow:0 -6px #4fd08f,-6px 0 #4fd08f,6px 0 #4fd08f,0 6px #23805a,inset 0 6px #a6f3c8}.two{background:#e8674f;color:#3d0f12;box-shadow:0 -6px #e8674f,-6px 0 #e8674f,6px 0 #e8674f,0 6px #96322f,inset 0 6px #ffb199}
    .turn img{position:static}.turn header img{width:80px}.turn h1{font:400 44px/44px D;color:#ffc45e}.c{background:#ffe7c2;color:#3f2a3c;font:400 18px/19px B;box-shadow:inset 0 -6px #d1a274}.board{gap:10px!important}.c.out{background:#2a1626;color:#91728a;box-shadow:inset 0 0 0 4px #5a3d50}.turn footer{padding:0 6px 8px;gap:26px!important}.guess{background:#e8674f;color:#3d0f12;box-shadow:0 -6px #e8674f,-6px 0 #e8674f,6px 0 #e8674f,0 6px #96322f,inset 0 6px #ffb199}`,
    home: () => `<div class="logo">Guezzo</div><div class="sub">Everyone has a secret. Find theirs.</div><div class="say">Mythical Creatures</div><img class="chest" src="${art('tile_0091')}"><b class="arr" style="left:34px">&lt;</b><b class="arr" style="right:34px">&gt;</b>
      <img src="${art('tile_0084')}" style="left:26px;top:536px;width:80px"><img src="${art('tile_0096')}" style="left:112px;top:536px;width:80px"><img src="${art('tile_0108')}" style="left:198px;top:536px;width:80px;transform:scaleX(-1)"><img src="${art('tile_0109')}" style="left:284px;top:536px;width:80px;transform:scaleX(-1)">${btns()}`,
  },
  {
    id: 'doodle', name: 'Hunchilla', look: 'Back of the notebook', cat: 'cartoons', face: face('open-peeps', 'Zoe'), rough: true,
    fonts: { D: 'gaegu', B: 'gaegu' },
    css: `.s{background:#fdfdff;color:#1f3bb3;background-image:linear-gradient(#cfe0f7 1.5px,#0000 1.5px),linear-gradient(90deg,#cfe0f7 1.5px,#0000 1.5px);background-size:24px 24px}.s:before{content:"";position:absolute;left:46px;top:0;bottom:0;width:2px;background:#ff9aa8}
    .logo{position:absolute;top:52px;left:0;right:0;text-align:center;font:700 86px D;transform:rotate(-4deg);letter-spacing:-.03em}.hl{position:absolute;left:46px;top:112px;width:300px;height:30px;background:#ffe94d;transform:rotate(-4deg);mix-blend-mode:multiply;border-radius:6px 14px 4px 12px}
    .card{position:absolute;left:78px;top:214px;width:234px;height:246px;transform:rotate(2deg);text-align:center;font:700 37px/36px D;padding-top:22px;color:#222}.card svg.i{width:110px;height:110px;display:block;margin:0 auto 12px;color:#e0355f}
    .pe{position:absolute;top:498px;left:20px;right:20px;display:flex;justify-content:space-between}.pe svg{width:112px;height:112px}
    .play{position:absolute;left:24px;right:24px;bottom:34px;display:grid;gap:14px}.btn{height:72px;font:700 33px B}.two{color:#e0355f}
    .note{position:absolute;right:14px;top:186px;font:700 23px D;color:#e0355f;transform:rotate(7deg)}
    .turn header svg{width:88px;height:88px}.turn h1{font:700 50px/46px D}.turn header p,.tip{font:700 23px/24px B!important}.c{font:700 21px/20px B;color:#222;background:#fff}.c.out{color:#9aa3bd}.guess{color:#e0355f}`,
    home: () => `<div class="hl"></div><div class="logo">Hunchilla</div><div class="note">see all 40!</div><div class="card" data-rough="card">${icon('fluent-emoji-high-contrast', 'television')}Cartoon<br>Characters</div><div class="pe">${face('open-peeps', 'Zoe')}${face('open-peeps', 'Mo')}${face('open-peeps', 'Ann')}</div>${btns().replace('one"', 'one" data-rough="blue"').replace('two"', 'two" data-rough="red"')}`,
  },
  {
    id: 'puffy', name: 'Guessamo', look: 'Soft and squishy', cat: 'desserts', face: `<span class="pal"><img src="${art('pink_body_circle')}"><img src="${art('face_d')}"></span>`,
    fonts: { D: 'fredoka', B: 'fredoka' },
    css: `.s{background:radial-gradient(circle at 20% 10%,#ffe3f1,#0000 50%),radial-gradient(circle at 90% 40%,#d3eaff,#0000 55%),linear-gradient(#fbe9ff,#d8e2ff);color:#4b3b8f}
    .pal{position:relative;display:inline-block;width:92px;height:92px}.pal img{position:absolute;inset:0;width:100%}.pal img+img{width:62%;left:19%;top:24%}
    .logo{position:absolute;top:52px;left:0;right:0;text-align:center;font:700 69px D;letter-spacing:-.03em;color:#7a5cff;text-shadow:0 2px 0 #fff,0 7px 14px #7a5cff55}
    .tile{position:absolute;left:65px;top:176px;width:260px;height:290px;border-radius:64px;background:linear-gradient(160deg,#fff,#ffd9ea);box-shadow:0 26px 44px #b28be066,inset 0 -14px 24px #ffaad0aa,inset 0 10px 12px #fff;text-align:center;font:600 34px D}.tile svg{width:176px;height:176px;margin:26px 0 8px;filter:drop-shadow(0 14px 14px #c6709988)}
    .side{position:absolute;top:216px;width:200px;height:210px;border-radius:54px;box-shadow:inset 0 -14px 24px #0001,inset 0 10px 12px #fff9}
    .pals{position:absolute;top:506px;left:22px;right:22px;display:flex;justify-content:space-between}.pals .pal{width:78px;height:78px}
    .play{position:absolute;left:22px;right:22px;bottom:38px;display:grid;grid-template-columns:1.25fr 1fr;gap:14px}.btn{height:92px;border-radius:46px;font:600 25px B;color:#fff;background:linear-gradient(#9d83ff,#6d4dff);box-shadow:0 16px 26px #6d4dff66,inset 0 -9px 14px #4a2fd099,inset 0 7px 8px #ffffff88}.two{background:linear-gradient(#ff9cc8,#ff5fa2);box-shadow:0 16px 26px #ff5fa266,inset 0 -9px 14px #d02f7a88,inset 0 7px 8px #ffffff88}
    .all{position:absolute;top:614px;left:0;right:0;text-align:center;font:600 19px B}
    .turn h1{font:700 42px/42px D;color:#7a5cff}.c{border-radius:28px;background:linear-gradient(#fff,#f1eaff);box-shadow:0 8px 14px #a48be04d,inset 0 -6px 10px #cfc0ff88,inset 0 4px 4px #fff;font:600 17px/19px B}.c.out{background:#cdd3f3;box-shadow:inset 0 6px 10px #8f97cf66;color:#8a8fbe}.turn .btn{height:74px}.guess{background:linear-gradient(#ff9cc8,#ff5fa2);box-shadow:0 12px 20px #ff5fa255,inset 0 -9px 14px #d02f7a88,inset 0 7px 8px #ffffff88}`,
    home: () => `<div class="logo">Guessamo</div><i class="side" style="left:-150px;background:#bfe3ff"></i><i class="side" style="right:-150px;background:#fff0b8"></i><div class="tile">${icon('fluent-emoji', 'doughnut')}<br>Desserts</div><div class="pals">${[['blue_body_squircle', 'face_a'], ['pink_body_circle', 'face_d'], ['yellow_body_square', 'face_g'], ['green_body_rhombus', 'face_c']].map(([b, f]) => `<span class="pal"><img src="${art(b)}"><img src="${art(f)}"></span>`).join('')}</div><div class="all">See all 40</div>${btns()}`,
  },
  {
    id: 'show', name: 'Peekaboss', look: 'Game show', cat: 'movies', face: `<span class="fr">${face('bears', 'Priya')}</span>`,
    fonts: { D: 'limelight', B: 'rubik' },
    css: `.s{background:repeating-linear-gradient(90deg,#8d0f24 0 10px,#c21f38 22px,#e03a4e 30px,#c21f38 38px,#8d0f24 52px);color:#fff4d6}.s:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 70% 46% at 50% 44%,#ffe9a855,#0000),linear-gradient(#22040a99,#0000 26%,#0000 60%,#1a0307ee)}
    .val{position:absolute;top:0;left:0;right:0;height:46px;background:radial-gradient(circle at 39px -8px,#e03a4e 0 34px,#ffc83d 35px 41px,#0000 42px) 0 0/78px 46px}
    .sign{position:absolute;left:22px;right:22px;top:72px;height:132px;border-radius:26px;background:#2b0a3a;box-shadow:0 0 0 16px #ffc83d,0 0 0 20px #a86a08,0 16px 30px #0009}.sign b{display:grid;place-items:center;height:100%;font:400 54px D;color:#ffe9a8;text-shadow:0 0 18px #ffb52e}
    .bulb{position:absolute;width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 8px 3px #fff3b0}
    .tk{position:absolute;left:70px;top:248px;width:250px;height:204px;background:#fff4d6;color:#7a1023;text-align:center;border-radius:14px;box-shadow:0 14px 0 #0004,inset 0 0 0 5px #fff4d6,inset 0 0 0 8px #c21f38;font:400 37px D;-webkit-mask:radial-gradient(circle at 0 50%,#0000 17px,#000 18px) 0 0/51% 100% no-repeat,radial-gradient(circle at 100% 50%,#0000 17px,#000 18px) 100% 0/51% 100% no-repeat}.tk svg{width:96px;height:96px;margin-top:22px;display:inline-block}
    .pods{position:absolute;left:18px;right:18px;top:478px;display:flex;gap:10px}.pods div{flex:1}.pods .fr{display:block;height:84px;overflow:hidden;border-radius:44px 44px 0 0;border:5px solid #ffc83d;border-bottom:0}.pods svg{width:100%;height:auto;display:block}.pods b{display:block;height:74px;background:linear-gradient(#ffd766,#d98d12);color:#5c2a00;font:400 27px/64px D;text-align:center;box-shadow:inset 0 5px #fff3b0}.pods div:nth-child(2){margin-top:-18px}.pods div:nth-child(2) b{height:92px}
    .play{position:absolute;left:20px;right:20px;bottom:36px;display:grid;grid-template-columns:1fr 1fr;gap:14px}.btn{height:78px;border-radius:16px;font:800 22px B;background:linear-gradient(#ffe48a,#ffb81f);color:#5c1a00;box-shadow:0 7px 0 #9a5504,inset 0 3px #fff9}.two{background:linear-gradient(#5b2b86,#3d1560);color:#ffe9a8;box-shadow:0 7px 0 #1e0533,inset 0 3px #a677d8}
    .turn .fr{display:block;width:80px;height:80px;border-radius:50%;overflow:hidden;border:5px solid #ffc83d}.fr svg{width:100%;height:100%}.turn h1{font:400 40px/42px D;color:#ffe9a8}.c{background:#fff4d6;color:#5c1022;border-radius:10px;font:700 15px/18px B;box-shadow:inset 0 0 0 3px #fff4d6,inset 0 0 0 5px #e2b14a,0 4px 0 #0005}.c.out{background:#4c0a18;box-shadow:inset 0 0 0 2px #a83a4b;color:#d58a94}.guess{background:linear-gradient(#5b2b86,#3d1560);color:#ffe9a8;box-shadow:0 7px 0 #1e0533,inset 0 3px #a677d8}`,
    home: () => `<i class="val"></i><div class="sign"><b>Peekaboss</b>${cells(13, (i) => `<i class="bulb" style="left:${2 + i * 27.4}px;top:-13px"></i><i class="bulb" style="left:${2 + i * 27.4}px;bottom:-13px"></i>`)}${cells(4, (i) => `<i class="bulb" style="left:-13px;top:${16 + i * 30}px"></i><i class="bulb" style="right:-13px;top:${16 + i * 30}px"></i>`)}</div><div class="tk">${icon('fluent-emoji', 'clapper-board')}<br>Movies</div><div class="pods">${['Bo', 'Priya', 'Mo'].map((n) => `<div><span class="fr">${face('bears', n)}</span><b>${n}</b></div>`).join('')}</div>${btns()}`,
  },
  {
    id: 'garden', name: 'Nopadoo', look: 'Window garden', cat: 'fruits', face: face('sprouts', 'Ann'),
    fonts: { D: 'darumadrop-one', B: 'fredoka' },
    css: `.s{background:#ffd9c7;color:#24513f}.win{position:absolute;left:22px;right:22px;top:26px;height:560px;border-radius:173px 173px 0 0;overflow:hidden;box-shadow:0 0 0 12px #fff,0 0 0 15px #e9b59b}.win>svg{position:absolute;height:560px;width:560px;left:-110px}
    .logo{position:absolute;top:122px;left:0;right:0;text-align:center;font:400 74px D;color:#24513f}
    .pk{position:absolute;left:105px;top:238px;width:180px;height:232px;border-radius:12px;background:#fffdf5;box-shadow:0 10px 0 #24513f30;transform:rotate(-3deg);text-align:center;font:400 38px D}.pk:before{content:"";display:block;height:20px;background:repeating-linear-gradient(90deg,#ff8f6b 0 12px,#fffdf5 12px 24px);border-radius:12px 12px 0 0}.pk svg{width:116px;height:116px;margin:16px 0 0}
    .pk.l{left:-96px;transform:rotate(-10deg);background:#cfe8ff}.pk.r{left:306px;transform:rotate(8deg);background:#ffe59a}
    .sill{position:absolute;left:0;right:0;top:586px;height:34px;background:#fff;box-shadow:0 8px 0 #e9b59b}.pots{position:absolute;left:14px;right:14px;top:478px;display:flex;justify-content:space-between}.pots svg{width:112px;height:112px}
    .play{position:absolute;left:22px;right:22px;bottom:36px;display:grid;gap:12px}.btn{height:72px;border-radius:22px;font:600 25px B;background:#2f7a57;color:#fff}.two{background:#fff;color:#24513f}
    .turn header svg{width:92px;height:92px}.turn h1{font:400 46px/44px D}.c{background:#fffdf5;border-radius:14px;font:600 17px/19px B;box-shadow:0 4px 0 #e9b59b}.c.out{background:#f4bfa8;box-shadow:none;color:#a9705a}.guess{background:#fff;color:#24513f}`,
    home: () => `<div class="win">${face('landscape', 'Mo')}</div><div class="logo">Nopadoo</div><div class="pk l"></div><div class="pk r"></div><div class="pk">${icon('fluent-emoji-flat', 'watermelon')}<br>Fruits</div><div class="sill"></div><div class="pots">${['Bo', 'Mo', 'Ann'].map((n) => face('sprouts', n)).join('')}</div>${btns()}`,
  },
  {
    id: 'space', name: 'Secrillion', look: 'Little planets', cat: 'space', face: face('voxel-bot', 'Ann'),
    fonts: { D: 'rubik-mono-one', B: 'rubik' },
    css: `.s{background:radial-gradient(circle at 80% 100%,#7b2f6b,#0000 60%),radial-gradient(circle at 0 0,#1f4f7a,#0000 55%),#15143a;color:#fff}.s:before{content:"";position:absolute;inset:0;background:radial-gradient(#fff 1.4px,#0000 2px) 0 0/167px 183px,radial-gradient(#ffffff99 1px,#0000 1.6px) 21px 37px/97px 131px,radial-gradient(#ffd9a8 1.8px,#0000 2.4px) 50px 12px/231px 277px}
    .logo{position:absolute;top:64px;left:0;right:0;text-align:center;font:400 41px D;letter-spacing:-.06em}
    .orb{position:absolute;border:2px dashed #ffffff55;border-radius:50%}.pl{position:absolute;border-radius:50%;overflow:hidden}.pl svg{position:absolute;inset:-42%;width:184%;height:184%}
    .cat{position:absolute;left:0;right:0;top:474px;text-align:center;font:400 30px D;letter-spacing:-.05em}.cat small{display:block;font:600 18px B;letter-spacing:0;margin-top:8px;color:#ffcfae}
    .bots{position:absolute;top:556px;left:24px;right:24px;display:flex;justify-content:space-between}.bots svg{width:84px;height:84px}
    .play{position:absolute;left:22px;right:22px;bottom:38px;display:grid;grid-template-columns:1fr 1fr;gap:12px}.btn{height:76px;font:700 22px B;background:#ff9d6e;color:#3a0f2e;clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)}.two{background:#7fe0ff;color:#0c2a4d}
    .turn header svg{width:84px;height:84px}.turn h1{font:400 30px/36px D;letter-spacing:-.05em}.c{background:#3a3a72;box-shadow:inset 0 0 0 2px #8f90cf;font:600 16px/18px B;border-radius:8px}.c.out{background:#1b1a45;box-shadow:inset 0 0 0 1.5px #45447a;color:#8d8bb8}.guess{background:#7fe0ff;color:#0c2a4d}`,
    home: () => `<div class="orb" style="left:-40px;top:62px;width:470px;height:470px"></div><div class="logo">Secrillion</div><div class="pl" style="left:75px;top:196px;width:240px;height:240px">${face('planets', 'Ann')}</div><div class="pl" style="left:-44px;top:250px;width:92px;height:92px">${face('planets', 'Mo')}</div><div class="pl" style="right:-38px;top:210px;width:84px;height:84px">${face('planets', 'Priya')}</div><div class="pl" style="right:40px;top:426px;width:36px;height:36px">${face('planets', 'Bo')}</div><div class="cat">Outer Space<small>Swipe, or see all 40</small></div><div class="bots">${['Bo', 'Priya', 'Mo', 'Ann'].map((n) => face('voxel-bot', n)).join('')}</div>${btns()}`,
  },
  {
    id: 'clay', name: 'Mumzle', look: 'Clay shelf', cat: 'desserts', face: face('clay', 'Priya'),
    fonts: { D: 'titan-one', B: 'fredoka' },
    css: `.s{background:#86b9b0;color:#23403f}.s:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 12%,#d6efe2,#0000 62%)}.s>*{z-index:1}
    .logo{position:absolute;top:56px;left:0;right:0;text-align:center;font:400 82px D;color:#e8674a;text-shadow:0 1px 0 #ff9d80,0 3px 0 #c94f35,0 6px 0 #b8432b,0 14px 16px #23403f55}
    .row{position:absolute;left:0;right:0;display:flex;justify-content:space-evenly;align-items:end;padding:0 26px}.row svg{width:112px;height:112px;margin-bottom:-9px;filter:drop-shadow(0 6px 5px #23403f44)}
    .plank{position:absolute;left:20px;right:20px;height:22px;border-radius:7px;background:linear-gradient(#f2cf9d,#d9a466 55%,#a8713c);box-shadow:0 14px 16px #23403f4d}
    .tag{position:absolute;left:95px;top:458px;width:200px;height:74px;border-radius:22px;background:#fff3d9;box-shadow:0 5px 0 #dcbf8c,0 14px 14px #23403f40;display:grid;place-items:center;font:400 32px D;color:#e8674a}.tag:before,.tag:after{content:"";position:absolute;top:-42px;width:4px;height:44px;background:#a8713c;left:38px}.tag:after{left:auto;right:38px}
    .all{position:absolute;top:556px;left:0;right:0;text-align:center;font:600 19px B}
    .play{position:absolute;left:24px;right:24px;bottom:38px;display:grid;gap:18px}.btn{height:80px;border-radius:30px 34px 28px 36px;font:400 28px D;color:#fff;background:linear-gradient(#f08463,#e0593c);box-shadow:inset 0 5px 5px #ffc2ab,inset 0 -9px 9px #a93d26,0 10px 14px #23403f55}.two{background:linear-gradient(#ffd56e,#f0b233);color:#5a3a00;box-shadow:inset 0 5px 5px #fff0bd,inset 0 -9px 9px #b87d12,0 10px 14px #23403f55}
    .turn header svg{width:92px;height:92px}.turn h1{font:400 42px/42px D;color:#c94f35}.c{background:#fff3d9;border-radius:18px 21px 17px 22px;font:600 17px/19px B;box-shadow:inset 0 3px 3px #fff,inset 0 -5px 5px #dcbf8c,0 5px 7px #23403f40}.c.out{background:#6fa39a;color:#33605a;box-shadow:inset 0 5px 6px #4b7d75}.guess{background:linear-gradient(#ffd56e,#f0b233);color:#5a3a00;box-shadow:inset 0 5px 5px #fff0bd,inset 0 -9px 9px #b87d12,0 10px 14px #23403f55}`,
    home: () => `<div class="logo">Mumzle</div><div class="row" style="top:180px">${['Priya', 'Bo', 'Zoe'].map((n) => face('clay', n)).join('')}</div><i class="plank" style="top:280px"></i><div class="row" style="top:316px">${['Mo', 'Ann', 'Sam'].map((n) => face('clay', n)).join('')}</div><i class="plank" style="top:416px"></i><div class="tag">Desserts</div><div class="all">See all 40</div>${btns()}`,
  },
  {
    id: 'comic', name: 'Guezzo', look: 'Comic book', cat: 'superheroes', face: face('lorelei', 'Zoe'),
    fonts: { D: 'bungee', B: 'grandstander' },
    css: `.s{background:#fff;color:#000}.p{position:absolute;overflow:hidden;border:5px solid #000}.dots{background:radial-gradient(circle,#ff3d7f 34%,#0000 37%) 0 0/11px 11px,#ffd3e2}.rays{background:repeating-conic-gradient(from 0deg at 50% 62%,#ffe100 0 7deg,#fff 7deg 14deg)}.cy{background:radial-gradient(circle,#00a5e0 30%,#0000 34%) 0 0/9px 9px,#c9f0ff}
    .p svg{position:absolute}.logo{position:absolute;left:0;right:0;top:20px;text-align:center;font:400 78px D;color:#ffe100;-webkit-text-stroke:12px #000;paint-order:stroke fill;transform:rotate(-3deg);text-shadow:6px 8px 0 #ff3d7f}
    .bub{position:absolute;background:#fff;border:4px solid #000;border-radius:50%;display:grid;place-items:center;text-align:center;font:800 21px/23px B}.bub:after{content:"";position:absolute;width:20px;height:20px;background:#fff;border:solid #000;border-width:0 4px 4px 0;bottom:-11px;left:46%;transform:skewX(24deg) rotate(38deg)}
    .cap{position:absolute;background:#ffe100;border:4px solid #000;font:800 25px B;padding:9px 13px 5px}
    .play{position:absolute;left:14px;right:14px;bottom:20px;display:grid;grid-template-columns:1.2fr 1fr;gap:10px}.btn{height:88px;font:400 23px D;border:5px solid #000;background:#ff3d7f;color:#fff}.two{background:#00a5e0;color:#000}
    .turn{background:#fff}.turn header{border:5px solid #000;margin:-4px 0 0;background:radial-gradient(circle,#00a5e0 30%,#0000 34%) 0 0/9px 9px,#c9f0ff;height:96px;overflow:hidden}.turn header svg{width:106px;height:106px;align-self:start}.turn header>div{background:#fff;border:4px solid #000;padding:7px 14px 5px}.turn h1{font:400 28px/30px D}.turn header p,.tip{font:700 18px/20px B!important}.c{border:3px solid #000;font:700 17px/18px B;background:#fff}.c:nth-child(5n+2){background:#ffe100}.c.out{background:repeating-linear-gradient(45deg,#000 0 2px,#fff 2px 6px)!important;color:#000}.c.out{color:#555}.c.out{border-color:#999;background:radial-gradient(circle,#bbb 26%,#0000 30%) 0 0/8px 8px,#fff!important}.guess{background:#ffe100;color:#000}.end{background:#ff3d7f}`,
    home: () => `<div class="p rays" style="left:14px;right:14px;top:14px;height:348px">${face('lorelei', 'Ann').replace('<svg', '<svg style="width:270px;height:270px;left:46px;top:84px"')}</div><div class="logo">Guezzo</div><div class="bub" style="right:24px;top:132px;width:122px;height:76px">Is it<br>a villain?</div><div class="cap" style="left:8px;top:330px">Superheroes</div>
      <div class="p dots" style="left:14px;width:176px;top:374px;height:236px">${face('lorelei', 'Zoe').replace('<svg', '<svg style="width:190px;height:190px;left:-8px;top:54px"')}</div><div class="p cy" style="right:14px;width:176px;top:374px;height:236px">${face('lorelei', 'Bo').replace('<svg', '<svg style="width:190px;height:190px;left:-8px;top:54px"')}</div><div class="bub" style="right:28px;top:386px;width:92px;height:52px;font-size:28px">Nope!</div>
      <div class="p" style="left:14px;right:14px;top:622px;height:82px;display:grid;place-items:center;font:800 25px B">See all 40 categories</div>${btns()}`,
  },
  {
    id: 'files', name: 'Hunzle', look: 'Secret files', cat: 'countries', face: `<span class="ph">${face('shadows', 'Priya')}</span>`,
    fonts: { D: 'courier-prime', B: 'courier-prime' },
    css: `.s{background:#2f5d50;color:#2b2320}.s:before{content:"";position:absolute;inset:0;background:radial-gradient(#ffffff0f 1px,#0000 1.5px) 0 0/7px 7px,radial-gradient(ellipse at 40% 20%,#ffffff26,#0003)}.fold{position:absolute;left:12px;right:12px;top:104px;height:496px;background:#e6bd72;border-radius:6px 6px 10px 10px;box-shadow:0 16px 22px #0006}.fold:before{content:"Case 40";position:absolute;left:0;top:-38px;width:148px;height:42px;border-radius:12px 18px 0 0;background:#e6bd72;font:700 20px/48px D;padding-left:20px}
    .paper{position:absolute;left:18px;right:18px;top:18px;bottom:22px;background:#fffdf4;transform:rotate(-1.2deg);box-shadow:0 3px 6px #0004;padding:22px 22px}.logo{font:700 78px/70px D;letter-spacing:-.07em}.ln{font:400 19px/33px B;margin-top:4px}.ln i{background:#2b2320;color:#2b2320;border-radius:2px}
    .ph{display:inline-block;padding:7px 7px 20px;background:#fff;box-shadow:0 3px 9px #0006}.ph svg{display:block;width:100%;height:100%;background:#cfdcd6}.phs{position:absolute;left:12px;top:226px;display:flex;gap:7px}.phs .ph{width:97px;height:122px;overflow:hidden}.phs svg{height:auto}
    .st{position:absolute;right:12px;bottom:12px;border:5px solid #c22f2f;color:#c22f2f;font:700 23px D;padding:8px 8px 2px;transform:rotate(-8deg);border-radius:6px}.sub{position:absolute;left:22px;bottom:18px;font:700 20px D;text-decoration:underline}
    .clip{position:absolute;right:62px;top:78px;width:22px;height:66px;border:5px solid #aab4b8;border-radius:14px}
    .play{position:absolute;left:20px;right:20px;bottom:34px;display:grid;gap:14px}.btn{height:78px;font:700 28px/82px D;background:#c22f2f;color:#fff;border-radius:6px;box-shadow:0 5px 0 #7d1919}.two{background:#fffdf4;color:#2b2320;box-shadow:0 5px 0 #b3a98f}
    .turn{color:#fff}.turn header .ph{width:76px;height:88px;transform:rotate(-4deg)}.turn h1{font:700 48px/44px D;letter-spacing:-.05em}.turn header p,.tip{font:400 20px/22px B!important}.c{background:#fffdf4;color:#2b2320;font:700 17px/18px B;box-shadow:0 3px 4px #0005;border-radius:2px}.c.out{background:#214539;color:#a9cabf;box-shadow:none}.c.out:after{content:"";position:absolute;left:9%;right:9%;top:calc(50% - 11px);height:20px;border-top:2px solid #a9cabf;top:calc(50% - 4px);height:0}.guess{background:#fffdf4;color:#2b2320;box-shadow:0 5px 0 #b3a98f}`,
    home: () => `<div class="fold"><div class="paper"><div class="logo">Hunzle</div><div class="ln">The secret is <i>xxxxxxxx</i>.<br>Ask yes or no<br>until you crack it.</div><div class="phs">${['Priya', 'Bo', 'Mo'].map((n) => `<span class="ph">${face('shadows', n)}</span>`).join('')}</div><div class="sub">See all 40</div><div class="st">Countries</div></div></div><i class="clip"></i>${btns()}`,
  },
  {
    id: 'neon', name: 'Guezzo', look: 'Robot arcade', cat: 'games', face: `<span class="scr">${face('pixelbot', 'Priya')}</span>`,
    fonts: { D: 'tilt-neon', B: 'rubik' },
    css: `.s{background:#160a3a;color:#e9e4ff}.floor{position:absolute;left:-200px;right:-200px;bottom:-40px;height:420px;background:linear-gradient(#ff4fd84d 3px,#0000 3px) 0 0/100% 44px,linear-gradient(90deg,#ff4fd84d 3px,#0000 3px) 0 0/64px 100%;transform:perspective(320px) rotateX(58deg);transform-origin:50% 100%}
    .logo{position:absolute;top:44px;left:0;right:0;text-align:center;font:400 104px D;color:#fff3fd;text-shadow:0 0 6px #ff4fd8,0 0 18px #ff4fd8,0 0 44px #ff2fc4}
    .cab{position:absolute;left:55px;top:196px;width:280px;height:276px;border-radius:34px;background:linear-gradient(#3b2390,#26146a);box-shadow:0 0 0 4px #59f0ff,0 0 26px #59f0ff99,0 24px 40px #0008;padding:20px}.cab .scr{width:240px;height:164px}.cab b{display:block;text-align:center;font:400 37px/64px D;color:#bdf8ff;text-shadow:0 0 14px #59f0ff}
    .scr{display:block;border-radius:18px;overflow:hidden;position:relative;box-shadow:inset 0 0 0 3px #0008}.scr svg{position:absolute;width:100%;left:0;top:50%;transform:translateY(-50%)}.scr:after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,#ffffff2e 0 24%,#0000 25%)}
    .bots{position:absolute;left:22px;right:22px;top:508px;display:flex;justify-content:space-between}.bots .scr{width:78px;height:78px}.all{position:absolute;top:608px;left:0;right:0;text-align:center;font:600 18px B;color:#bdf8ff}
    .play{position:absolute;left:22px;right:22px;bottom:36px;display:grid;grid-template-columns:1fr 1fr;gap:16px}.btn{height:82px;border-radius:41px;font:400 27px D;color:#fff3fd;background:#5a1160;box-shadow:inset 0 0 0 4px #ff4fd8,0 0 22px #ff4fd8aa}.two{background:#0f3f63;color:#e0fcff;box-shadow:inset 0 0 0 4px #59f0ff,0 0 22px #59f0ffaa}
    .turn .scr{width:80px;height:80px}.turn h1{font:400 46px/52px D;text-shadow:0 0 14px #ff4fd8}.c{border-radius:14px;background:#33208a;box-shadow:inset 0 0 0 2px #8f78ff;font:600 16px/18px B}.c.out{background:#1c0e4a;box-shadow:none;color:#7a6bb5}.guess{background:#0f3f63;color:#e0fcff;box-shadow:inset 0 0 0 4px #59f0ff,0 0 22px #59f0ffaa}`,
    home: () => `<i class="floor"></i><div class="logo">Guezzo</div><div class="cab"><span class="scr">${face('pixelbot', 'Ann')}</span><b>Video games</b></div><div class="bots">${['Priya', 'Bo', 'Mo', 'Sam'].map((n) => `<span class="scr">${face('pixelbot', n)}</span>`).join('')}</div><div class="all">See all 40</div>${btns()}`,
  },
  {
    id: 'marbles', name: 'Mumzle', look: 'Marbles', cat: 'instruments', face: face('marbles', 'Zoe'),
    fonts: { D: 'unbounded', B: 'unbounded' },
    css: `.s{background:#fff;color:#1b1b3a}.top{display:flex;justify-content:space-between;align-items:center;padding:28px 24px 0;font:500 16px B}.logo{font:800 27px D;letter-spacing:-.05em}
    .m{position:absolute}.m svg{width:100%;height:100%;display:block}.nm{position:absolute;left:24px;top:470px;font:300 42px/46px D;letter-spacing:-.06em}
    .play{position:absolute;left:24px;right:24px;bottom:34px}.btn{height:74px;border-radius:37px;font:600 20px B;letter-spacing:-.02em;background:#1b1b3a;color:#fff}.two{margin-top:10px;background:linear-gradient(95deg,#ffd0e4,#d5d0ff 50%,#bdf0ff);color:#1b1b3a}
    .turn header svg{width:88px;height:88px}.turn h1{font:700 36px/40px D;letter-spacing:-.06em}.turn header p,.tip{font:400 15px/20px B!important}.c{border-radius:40px;font:500 12.5px/16px B;letter-spacing:-.03em;background:linear-gradient(120deg,#ffe3ef,#e6e2ff 55%,#d8f5ff)}.c.out{background:none;box-shadow:inset 0 0 0 1.5px #dcdce6;color:#8b8ba1}.turn .btn{font-size:17px;margin:0}`,
    home: () => `<div class="top"><b class="logo">Mumzle</b><span>See all 40</span></div>${[['Zoe', 64, 92, 306], ['Priya', -46, 60, 170], ['Ann', 8, 296, 150], ['Mo', 262, 368, 116], ['Sam', 292, 560, 78]].map(([n, x, y, w]) => `<div class="m" style="left:${x}px;top:${y}px;width:${w}px;height:${w}px">${face('marbles', n)}</div>`).join('')}<div class="nm">Musical<br>Instru&shy;ments</div>${btns()}`,
  },
  {
    id: 'peek', name: 'Hunzle', look: 'Peeking thumbs', cat: 'sports', face: `<span class="tb">${face('thumbs', 'Mo')}</span>`,
    fonts: { D: 'dela-gothic-one', B: 'rubik' },
    css: `.s{background:#ffe14a;color:#0b2f4a}.stripe{position:absolute;left:0;right:0;height:190px;overflow:hidden}.stripe .big{position:absolute;bottom:-34px;width:150px;height:150px}.stripe svg{width:100%;height:100%;display:block}
    .word{position:absolute;left:0;right:0;text-align:center;z-index:2}.logo{font:400 82px/84px D;letter-spacing:-.05em}.cat{font:400 40px D;color:#fff}
    .play{position:absolute;left:0;right:0;bottom:0;display:grid;grid-template-columns:1fr 1fr}.btn{height:112px;font:400 25px D;background:#0b2f4a;color:#fff}.two{background:#ff7f3f;color:#0b2f4a}
    .tb{display:block;width:88px;height:88px;border-radius:50%;overflow:hidden;background:#fff}.tb svg{width:100%;height:100%;display:block}.turn h1{font:400 40px/50px D;letter-spacing:-.03em}.c{background:#0b2f4a;color:#fff;font:700 16px/18px B;border-radius:44px 44px 8px 8px;padding-top:12px!important}.c.out{background:#f5cf1f;color:#8a6d00}.turn .btn{border-radius:14px;font-size:20px}`,
    home: () => `<div class="stripe" style="top:0;height:216px;background:#69d2e7">${[['Ann', 4], ['Mo', 122], ['Zoe', 240]].map(([n, x]) => `<div class="big" style="left:${x}px">${face('thumbs', n)}</div>`).join('')}</div><div class="word logo" style="top:232px">Hunzle</div>
      <div class="stripe" style="top:332px;height:224px;background:#ffe14a">${[['Bo', -6], ['Priya', 122], ['Sam', 250]].map(([n, x]) => `<div class="big" style="left:${x}px">${face('thumbs', n)}</div>`).join('')}</div><div class="stripe" style="top:556px;height:176px;background:#e8453c"></div><div class="word cat" style="top:588px">Sports</div><div class="word" style="top:654px;font:700 19px B;color:#fff">Swipe, or see all 40</div>${btns()}`,
  },
];
