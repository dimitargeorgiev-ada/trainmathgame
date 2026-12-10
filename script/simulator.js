/* Perspective cab renderer. Shares the route simulation and question gates. */
function addDriverCab(getState) {
  const ink = rgb(13, 20, 24);
  const steel = rgb(57, 67, 70);
  const pale = rgb(202, 215, 216);
  function line(x1, y1, x2, y2, w, c) {
    drawLine({ p1: vec2(x1, y1), p2: vec2(x2, y2), width: w, color: c });
  }
  function box(x, y, w, h, c) {
    drawRect({ pos: vec2(x, y), width: w, height: h, color: c });
  }
  function txt(t, x, y, size, c = pale) {
    drawText({ text: t, pos: vec2(x, y), size, color: c });
  }
  return add([z(25), fixed(), {
    draw() {
      const st = getState();
      if (!st.cab) return;
      const metro = st.route.theme === 'city';
      drawSprite({ sprite: artKey('atmosphere'), pos: vec2(0, 0), width: 1280, height: 720 });
      const horizon = 300;
      const offset = (st.distance * 2) % 2048;
      for (let x = -offset; x < 1280; x += 2048) {
        drawSprite({ sprite: artKey('landscape'), pos: vec2(x, 160), width: 2048, height: 200 });
      }
      box(0, horizon + 40, 1280, 210, rgb(81, 93, 73));
      if (metro) {
        box(58, 96, 1164, 414, rgb(18, 22, 25));
        // Receding masonry rings and wall lights use world-space depth, so
        // they approach the driver under power and retreat while reversing.
        for (let i = 23; i >= 0; i--) {
          const metres = ((i * 12 - st.distance) % 288 + 288) % 288;
          const p = 18 / (metres + 18);
          const left = 640 - 650*p, right = 640 + 650*p;
          const top = horizon - 310*p, bottom = horizon + 240*p;
          const shade = Math.round(44 + 20*p);
          const wall = rgb(shade, shade+3, shade+4);
          line(left,top,left,bottom,2+4*p,wall);
          line(right,top,right,bottom,2+4*p,wall);
          line(left,top,right,top,2+3*p,wall);
          for (let row = 1; row < 5; row++) {
            const y = top + (bottom-top)*row/5;
            line(left,y,640-70*p,y,1,wall);
            line(640+70*p,y,right,y,1,wall);
          }
          line(left, horizon+65*p, right, horizon+65*p,1,rgb(44,47,45));
          box(right-12*p,horizon-65*p,4+10*p,2+5*p,rgb(225,213,167));
          box(left+4*p,horizon-65*p,4+10*p,2+5*p,rgb(225,213,167));
        }
        // Continuous cable runs emphasise the vanishing point.
        for (const side of [-1,1]) {
          line(640+side*22,horizon+6,640+side*600,430,2,rgb(78,75,64));
          line(640+side*22,horizon+9,640+side*600,447,2,rgb(58,62,60));
        }
      }
      // Ballast fans out from the vanishing point; rail spacing follows depth.
      for (let y = horizon; y < 510; y += 2) {
        const p = (y-horizon)/210;
        line(640-p*450, y, 640+p*450, y, 2, rgb(91+18*p, 88+16*p, 79+14*p));
      }
      for (let i = 0; i < 32; i++) {
        const depth = ((i / 32 + st.distance / 95) % 1);
        const p = depth * depth;
        const y = horizon + p * 210;
        line(640-p*350, y, 640+p*350, y, 1+p*7, rgb(65, 64, 57));
      }
      for (const sign of [-1, 1]) {
        line(640, horizon, 640+sign*245, 510, 5, rgb(55, 59, 57));
        line(640, horizon, 640+sign*243, 510, 2, rgb(195, 199, 193));
        // Adjacent running line.
        line(740, horizon, 1420+sign*180, 510, 3, rgb(153, 160, 155));
      }
      const next = st.stops.find((s, i) => i > 0 && !s.cleared);
      const platform = st.stops.find(s => s.d-st.distance < 230 && s.d-st.distance > -95);
      if (platform) {
        const remaining = platform.d-st.distance;
        const p = 25/(Math.max(0,remaining-45)+25);
        // Widening platform face, tiled wall, light fittings and edge stripe.
        for (let y = horizon; y < 495; y += 3) {
          const depth = (y-horizon)/195;
          if (depth > p) continue;
          line(640-1000*depth,y,640-280*depth,y,3,rgb(158,157,145));
        }
        line(640,horizon,640-280*p,horizon+195*p,3,COLORS.yellow);
        for (let i = 10; i >= 0; i--) {
          const delta = remaining - 60 + i*18;
          if (delta < 0 || delta > 250) continue;
          const q = 25/(delta+25);
          const x = 640-590*q, top = horizon-190*q;
          line(x,top,x,horizon+160*q,3+6*q,rgb(144,154,149));
          line(x,top,640-280*q,top,3+7*q,rgb(233,227,201));
        }
        box(102, 351, 330, 57, rgb(24,56,70));
        txt(platform.name.toUpperCase(),115,362,19);
        txt('PLATFORM 1  /  '+(Math.abs(remaining)<=16 ? 'STOPPING ZONE' : 'APPROACH'),115,388,12,COLORS.cyan);
        if (Math.abs(remaining)<=16) {
          box(582,451,116,29,ink);
          txt('STOP  /  E DOORS',590,460,12,COLORS.yellow);
        }
        // Actual stopping board is at the forward end, beside the track.
        const boardScale = 30/(Math.max(0,remaining)+30);
        const bx = 640-330*boardScale, by = horizon+165*boardScale;
        line(bx,by,bx,by-85*boardScale,3,steel);
        box(bx-19*boardScale,by-115*boardScale,38*boardScale,34*boardScale,pale);
        txt(String(st.trainCars || 4),bx-8*boardScale,by-108*boardScale,Math.max(8,20*boardScale),ink);
      }
      st.route.signals.forEach((sig, i) => {
        const delta = sig-st.distance;
        if (delta < -10 || delta > 450) return;
        const p = 1-clamp(delta/480, 0, 1);
        const x = 640+330*p, y = horizon+150*p;
        line(x,y,x,y-85*p,4,steel);
        box(x-11*p,y-105*p,22*p,43*p,ink);
        drawCircle({ pos: vec2(x,y-85*p), radius: 5*p, color: st.signals[i].released ? COLORS.green : COLORS.red });
      });
      // Windscreen frame, seals and instrument desk.
      box(0,94,58,430,ink); box(1222,94,58,430,ink);
      line(59,96,98,499,14,steel); line(1221,96,1182,499,14,steel);
      line(70,490,1210,490,13,ink);
      line(880,480,1080,366,5,ink);
      box(0,502,1280,218,ink);
      box(0,503,1280,8,steel);
      box(80,524,310,111,rgb(29,40,43));
      txt('TRACTION / BRAKE',102,535,13,COLORS.muted);
      txt(st.control,102,560,26,st.control === 'BRAKING' ? COLORS.yellow : pale);
      txt(st.reverse ? 'DIRECTION   REVERSE' : 'DIRECTION   FORWARD',102,602,14,COLORS.cyan);
      drawCircle({ pos: vec2(525,580), radius: 63, color: steel });
      drawCircle({ pos: vec2(525,580), radius: 58, color: ink });
      for (let i = 0; i <= 8; i++) {
        const a = (140+i*32)*Math.PI/180;
        line(525+Math.cos(a)*48,580+Math.sin(a)*48,525+Math.cos(a)*54,580+Math.sin(a)*54,2,pale);
      }
      const a = (140+Math.min(1,Math.abs(st.speed)/100)*256)*Math.PI/180;
      line(525,580,525+Math.cos(a)*43,580+Math.sin(a)*43,3,COLORS.yellow);
      txt(String(Math.round(Math.abs(st.speed))),505,590,26);
      txt('MPH',510,622,12,COLORS.muted);
      box(650,524,325,111,rgb(22,35,39));
      txt('NEXT SCHEDULED CALL',670,535,13,COLORS.muted);
      txt(next ? next.name : 'SERVICE COMPLETE',670,559,22);
      txt(next ? Math.round(Math.abs(next.d-st.distance))+' m  /  LIMIT '+st.limit+' MPH' : 'All station tasks complete',670,598,16,COLORS.cyan);
      drawCircle({ pos: vec2(1060,552), radius: 10, color: st.doors ? COLORS.yellow : COLORS.green });
      txt(st.doors ? 'DOORS OPEN' : 'DOORS LOCKED',1020,575,13);
      txt('C  EXTERIOR',1020,610,13,COLORS.muted);
      // Compact stop diagram remains separate from the driving instruments.
      box(75,211,1130,51,ink);
      const gap = 1050/(st.stops.length-1);
      line(110,228,1160,228,3,COLORS.cyan);
      st.stops.forEach((s,i) => {
        const x = 110+i*gap;
        const complete = i === 0 || s.cleared;
        drawCircle({pos:vec2(x,228),radius:5,color:complete ? COLORS.green : pale});
        txt(s.name.length > 17 ? s.name.slice(0,15)+'..' : s.name,x-35,243,10,complete ? COLORS.green : pale);
      });
    }
  }]);
}

/* Consistent world-scale station architecture; all positions are tied to the
   leading cab's stop location, with enough platform behind for every car. */
function drawStationPlatform(start, end, stop, name, cars, cleared, trainId) {
  const box = (x,y,w,h,c) => drawRect({pos:vec2(x,y),width:w,height:h,color:c});
  const textAt = (t,x,y,size,c,font) => drawText({text:t,pos:vec2(x,y),size,color:c,font,anchor:'center',align:'center'});
  const line = (x,y,xx,yy,c,w=2) => drawLine({p1:vec2(x,y),p2:vec2(xx,yy),width:w,color:c});
  const navy = rgb(25,49,77), cream = rgb(224,222,204), metal = rgb(88,107,110);
  const major = ['London Bridge','Faversham','Sevenoaks','Tonbridge','Margate'].includes(name);
  const left = Math.max(-40,start), right = Math.min(width()+40,end);
  // Asphalt deck, buff tactile strip, yellow setback line and white coping.
  box(left,549,right-left,23,rgb(114,114,106));
  box(left,577,right-left,39,rgb(119,87,68));
  for(let y=580;y<GROUND;y+=8) {
    line(left,y,right,y,rgb(160,139,112),1);
    const shift=((y-580)/8)%2 ? 10 : 0;
    for(let x=Math.ceil((left-shift)/24)*24+shift;x<right;x+=24) line(x,y,x,y+8,rgb(160,139,112),1);
  }
  box(left,570,right-left,7,rgb(222,221,207));
  box(left,557,right-left,10,rgb(199,186,145));
  box(left,552,right-left,3,rgb(229,199,83));
  // Tactile paving and coping joints.
  for (let x = start + Math.max(0,Math.floor((-start)/32))*32; x + 26 <= right; x += 32) {
    box(x,570,1,7,rgb(129,131,123));
    for (let j = 0;j < 4;j++) {
      box(x+j*7,559,2,2,rgb(142,131,99));
      box(x+j*7+3,563,2,2,rgb(142,131,99));
    }
  }
  // The boundary fence follows the actual platform, including its short
  // final section. Furnished modules must fit completely inside both ends.
  const fenceStart = start + 8, fenceEnd = end - 8;
  box(Math.max(left,fenceStart),519,Math.max(0,Math.min(right,fenceEnd)-Math.max(left,fenceStart)),3,cream);
  box(Math.max(left,fenceStart),537,Math.max(0,Math.min(right,fenceEnd)-Math.max(left,fenceStart)),3,cream);
  for(let px=fenceStart+Math.max(0,Math.floor((left-fenceStart)/12))*12;px+4<=Math.min(right,fenceEnd);px+=12) {
    box(px,510,4,39,cream);
  }
  const moduleStart = start + 20;
  const first = Math.max(0,Math.floor((-moduleStart)/300));
  for (let i=first; moduleStart+i*300+290 <= end-20 && moduleStart+i*300 < right; i++) {
    const x = moduleStart+i*300;
    if(major || i%3===1) {
      // Traditional canopy: slate roof, scalloped valance, cast-iron brackets.
      box(x,453,290,8,rgb(65,75,80));
      box(x,461,290,5,cream);
      for(let j=0;j<290;j+=12) {
        drawCircle({pos:vec2(x+j+5,466),radius:5,color:cream});
      }
      for(const px of [x+22,x+265]) {
        box(px,470,5,79,metal);
        box(px-3,543,11,6,metal);
        line(px+2,492,px+30,470,metal,3);
        line(px+2,492,px-19,470,metal,3);
      }
      box(x+68,468,133,3,rgb(239,231,195));
    } else if(i%3===0) {
      // Glazed waiting shelter; all verticals terminate on the deck.
      box(x+38,481,120,67,rgb(103,131,137));
      for(const px of [x+38,x+96,x+154]) box(px,481,4,68,metal);
      line(x+42,486,x+88,539,rgb(167,189,188),1);
      line(x+100,486,x+147,539,rgb(167,189,188),1);
      box(x+31,475,135,7,metal);
    }
    // Slatted bench and covered litter bin.
    for(let row=0;row<3;row++) box(x+78,520+row*4,68,2,rgb(112,91,67));
    box(x+76,535,73,4,metal);
    for(const px of [x+82,x+139]) box(px,539,4,10,metal);
    box(x+178,525,19,24,navy);box(x+176,522,23,4,metal);
    box(x+182,529,11,4,rgb(21,27,30));
    if(!major) {
      box(x+238,466,4,83,metal);
      box(x+220,463,41,5,cream);
    }
    if (i%2===0) {
      const signSize = Math.min(16,190/Math.max(1,name.length)*1.6);
      const signWidth = Math.min(216, Math.max(72, name.length * signSize * 0.62 + 20));
      const signX = x + 143 - signWidth / 2;
      box(signX,493,signWidth,25,navy);
      textAt(name,x+143,505,signSize,COLORS.white);
      box(signX,516,signWidth,2,rgb(101,162,183));
    } else {
      // Amber LED departure information, with an untimed service message.
      box(x+65,484,159,31,rgb(20,25,27));
      textAt(trainId === 'class700' ? '1  Thameslink service' : '1  Southeastern service',x+144.5,495,10,rgb(231,177,70),'monospace');
      textAt(cleared ? 'Doors closing' : 'Calling at this station',x+144.5,508,9,rgb(231,177,70),'monospace');
    }
    box(x+5,484,24,30,navy);textAt('1',x+17,499,23,COLORS.white);
    if(i%4===2) {
      box(x+205,491,75,24,navy);
      textAt('Way out  >',x+242.5,503,12,COLORS.yellow);
      box(x+205,516,75,21,cream);
      textAt('Tickets',x+242.5,526.5,11,navy);
    }
  }
  // A small end barrier terminates on the deck; no furniture hangs over it.
  for (const edge of [start+8,end-8]) {
    if(edge < left || edge > right) continue;
    box(edge-2,516,4,33,metal);
    box(edge-5,528,10,3,cream);
  }
  if (stop > -50 && stop < width()+50) {
    box(stop-2,501,4,55,rgb(166,174,173));
    box(stop-18,473,36,29,rgb(230,233,225));
    textAt(String(cars),stop,487.5,20,rgb(20,29,33));
    box(stop-25,510,50,17,rgb(26,51,65));
    textAt('STOP',stop,518.5,10,COLORS.white);
    if (cleared) box(stop-12,551,24,3,COLORS.green);
  }
}

function drawRailwayScenery(scroll, theme = 'city') {
  const box = (x,y,w,h,c) => drawRect({pos:vec2(x,y),width:w,height:h,color:c});
  const line = (x,y,xx,yy,c,w=2) => drawLine({p1:vec2(x,y),p2:vec2(xx,yy),width:w,color:c});
  const tree = (x,y,s=1) => {
    box(x-3*s,y-48*s,6*s,48*s,rgb(81,70,53));
    for (const [dx,dy,r] of [[0,-65,25],[-18,-50,21],[18,-48,23]]) {
      drawCircle({pos:vec2(x+dx*s,y+dy*s),radius:r*s,color:rgb(67+dx/3,96-dx/3,65)});
    }
  };
  const house = (x,y,coastal=false) => {
    box(x,y-61,89,61,coastal ? rgb(203,196,174) : rgb(143,105,83));
    for (let i=0;i<30;i++) box(x-5+i*1.65,y-62-i,99-i*3.3,1,rgb(74,79,79));
    box(x+65,y-92,8,24,rgb(113,88,73));
    for (const wx of [12,55]) for (const wy of [-49,-25]) {
      box(x+wx,y+wy,18,16,rgb(191,194,179));
      box(x+wx+2,y+wy+2,14,12,rgb(61,86,94));
    }
    box(x+36,y-25,17,25,rgb(46,66,71));
  };
  // Mid-distance landmarks move more slowly than the trackside layer.
  const far = scroll*0.1;
  for (let i=Math.floor(far/500)-1;i<Math.floor(far/500)+4;i++) {
    const x=i*500-far;
    if(theme==='city') {
      box(x,420,150,126,rgb(119,132,134));
      for(let y=432;y<536;y+=20) for(let wx=x+10;wx<x+145;wx+=24) box(wx,y,12,10,rgb(159,176,175));
      box(x+210,456,110,90,rgb(133,128,115));
      box(x+245,414,32,132,rgb(113,117,112));
      box(x+252,402,18,13,rgb(82,91,92));
    } else if(theme==='country') {
      box(x,515,400,31,rgb(142,151,96));
      for(let r=0;r<4;r++) line(x,519+r*7,x+400,519+r*7,rgb(160,166,108),1);
      house(x+190,546);
    } else {
      box(x,481,430,65,rgb(59,119,145));
      for(let r=0;r<5;r++) line(x+20+r*18,490+r*10,x+160+r*35,490+r*10,rgb(147,184,184),1);
      line(x+270,480,x+270,451,rgb(219,219,201),2);
      line(x+270,451,x+292,477,rgb(231,228,204),3);
      line(x+254,481,x+290,481,rgb(58,70,77),4);
    }
  }
  // Buildings terminate at y=546. A continuous verge and retaining wall
  // connect their foundations to the foreground track, rather than sky.
  box(0,546,width(),GROUND-546,rgb(93,105,82));
  box(0,546,width(),7,rgb(118,121,108));
  box(0,590,width(),26,rgb(100,99,89));
  box(0,588,width(),4,rgb(149,147,132));
  if (theme !== 'city') {
    // Kent countryside and coastal verges, rather than continuous city blocks.
    const drift = scroll * 0.25;
    const base = Math.floor(drift / 210);
    for (let i = base-1; i < base+8; i++) {
      const x = i*210-drift;
      if (theme === 'country') {
        tree(x+42,546,0.8+hash(i)*0.4);
        if(i%3===0) house(x+95,546);
        if(i%4===0) {
          box(x+105,534,35,12,rgb(220,216,197));
          box(x+132,528,12,13,rgb(64,65,57));
          for(const dx of [109,132]) box(x+dx,544,3,7,rgb(60,62,54));
        }
        line(x,555,x+210,555,rgb(133,117,87));
        for(let j=0;j<210;j+=35) box(x+j,548,3,22,rgb(112,101,78));
      } else {
        box(x,526,140,20,rgb(180,172,140));
        box(x+20,520,3,26,rgb(98,108,90));
        box(x+120,520,3,26,rgb(98,108,90));
        if(i%3===0) house(x+60,546,true);
        else {
          const colours=[rgb(139,167,173),rgb(191,166,131),rgb(154,174,151)];
          for(let j=0;j<3;j++) {
            box(x+j*37,519,31,27,colours[j]);
            line(x+j*37-2,519,x+j*37+15,508,rgb(78,90,90),3);
            line(x+j*37+15,508,x+j*37+33,519,rgb(78,90,90),3);
            box(x+j*37+10,527,12,19,rgb(77,105,116));
          }
        }
      }
    }
    return;
  }
  const drift = scroll*0.36;
  const base = Math.floor(drift/330);
  for (let i=base-1;i<base+6;i++) {
    const x=i*330-drift, h=90+hash(i+34)*110;
    const brick=rgb(104+hash(i)*25,96+hash(i)*16,86+hash(i)*14);
    box(x,546-h,230,h,brick);
    box(x-3,542-h,236,5,rgb(64,72,72));
    for(let y=560-h;y<530;y+=23) {
      for(let wx=x+16;wx<x+220;wx+=38) {
        box(wx,y,23,14,rgb(46,64,71));
        box(wx+1,y+1,21,2,rgb(137,160,163));
        box(wx+11,y,1,14,rgb(154,155,143));
      }
    }
    box(x+90,518,29,28,rgb(45,53,54));
    if(i%3===0) {
      box(x+14,507,200,15,rgb(49,72,78));
      drawText({text:i%2===0 ? 'CORNER SHOP' : 'STATION CAFE',pos:vec2(x+35,510),size:11,color:COLORS.white});
      box(x+25,526,50,20,rgb(99,135,145));
    }
    tree(x+275,546,0.85);
    line(x+253,546,x+253,475,rgb(77,86,85),3);
    line(x+253,475,x+275,475,rgb(77,86,85),3);
    box(x+270,475,14,4,rgb(205,202,175));
    if(i%2===0) {
      box(x+243,532,58,14,rgb(85,109,123));
      box(x+254,522,32,12,rgb(85,109,123));
      box(x+257,524,25,8,rgb(149,173,176));
      for(const wx of [253,287]) drawCircle({pos:vec2(x+wx,546),radius:6,color:rgb(35,40,41)});
    }
  }
  // Trackside cabinets and scrub share a foundation, never floating in sky.
  const near=scroll*0.7;
  for(let i=Math.floor(near/380)-1;i<Math.floor(near/380)+5;i++) {
    const x=i*380-near;
    box(x,565,24,23,rgb(137,147,142));
    box(x+2,567,20,2,rgb(184,189,175));
    for(let j=0;j<4;j++) drawCircle({pos:vec2(x+65+j*12,586),radius:8+hash(i+j)*4,color:rgb(80,105,72)});
  }
}
