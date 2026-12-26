import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Supersampled scanline painter. Coordinates are in final pixels.
const S=3, N=1024*S, buf=new Uint8Array(N*N*3)
type Paint=string|((x:number,y:number)=>number[])
const colors = new Map<string,number[]>()
function rgb(s:string){
 const cached=colors.get(s)
 if(cached)return cached
 const color=[0,2,4].map(i=>parseInt(s.slice(i,i+2),16))
 colors.set(s,color)
 return color
}
function grad(a:string,b:string,y0:number,y1:number,xSlope=0){
 const l=rgb(a),r=rgb(b)
 return (x:number,y:number)=>{
  const t=Math.min(1,Math.max(0,(y+x*xSlope-y0)/(y1-y0)))
  return [l[0]+t*(r[0]-l[0]),l[1]+t*(r[1]-l[1]),l[2]+t*(r[2]-l[2])]
 }
}
function span(y:number,x0:number,x1:number,p:Paint,alpha:number){
 const end=Math.min(N,Math.ceil(x1*S-.5))
 const fixed=typeof p==='string'?rgb(p):null
 for(let x=Math.max(0,Math.ceil(x0*S-.5)),i=(y*N+x)*3;x<end;x++,i+=3){
  const c=fixed??(p as Function)(x/S,y/S)
  for(let k=0;k<3;k++) buf[i+k]=Math.round(buf[i+k]*(1-alpha)+c[k]*alpha)
 }
}
const ink='291924'
function oval(x:number,y:number,w:number,h:number,p:Paint,line=0,a=1,color=ink){
 if(line)oval(x,y,w+line,h+line,color)
 for(let j=Math.max(0,Math.ceil((y-h)*S-.5));j<Math.min(N,(y+h)*S-.5);j++){
  const dx=w*Math.sqrt(Math.max(0,1-(((j+.5)/S-y)/h)**2))
  span(j,x-dx,x+dx,p,a)
 }
}
function poly(points:number[],p:Paint,a=1){
 const rows:number[][]=[]
 for(let i=0;i<points.length;i+=2){
  let x=points[i],y=points[i+1],u=points[(i+2)%points.length],v=points[(i+3)%points.length]
  if(y>v){[x,u]=[u,x];[y,v]=[v,y]}
  for(let j=Math.max(0,Math.ceil(y*S-.5));j<Math.min(N,v*S-.5);j++)
   (rows[j]??=[]).push(x+(u-x)*((j+.5)/S-y)/(v-y))
 }
 rows.forEach((r,y)=>{
  r.sort((a,b)=>a-b)
  for(let i=0;i<r.length-1;i+=2)span(y,r[i],r[i+1],p,a)
 })
}
function stroke(pt:number[],p:Paint,w:number){
 const r=w/2
 for(let i=0;i<pt.length;i+=2){
  const x=pt[i],y=pt[i+1]
  oval(x,y,r,r,p)
  if(i===0)continue
  const u=pt[i-2],v=pt[i-1],k=r/Math.hypot(x-u,y-v),dx=(y-v)*k,dy=(u-x)*k
  if(isFinite(k))poly([u+dx,v+dy,x+dx,y+dy,x-dx,y-dy,u-dx,v-dy],p)
 }
}
function curve(d:string){
 const nums=d.match(/[CQ]|-?[\d.]+/g)!,pt=[+nums[0],+nums[1]]
 for(let i=2;i<nums.length;){
  const cmd=nums[i++]
  if(cmd!=='C'&&cmd!=='Q'){pt.push(+cmd,+nums[i++]);continue}
  const x=pt.at(-2)!,y=pt.at(-1)!,a=+nums[i++],b=+nums[i++],c=+nums[i++],e=+nums[i++]
  const u=cmd==='C'?+nums[i++]:0,v=cmd==='C'?+nums[i++]:0
  const n=Math.ceil(Math.sqrt(Math.hypot(a-x,b-y)+Math.hypot(c-a,e-b)+Math.hypot(u-c,v-e))*.9)+4
  for(let j=1;j<=n;j++){
   const t=j/n,s=1-t
   if(cmd==='Q')pt.push(s*s*x+2*s*t*a+t*t*c,s*s*y+2*s*t*b+t*t*e)
   else pt.push(s**3*x+3*s*s*t*a+3*s*t*t*c+t**3*u,s**3*y+3*s*s*t*b+3*s*t*t*e+t**3*v)
  }
 }
 return pt
}
function path(d:string,p:Paint,w=0,c=ink,a=1){
 const pt=curve(d)
 poly(pt,p,a)
 if(w)stroke([...pt,pt[0],pt[1]],c,w)
}
function line(d:string,p:Paint=ink,w=5){stroke(curve(d),p,w)}
function rect(x:number,y:number,w:number,h:number,p:Paint,a=1){poly([x,y,x+w,y,x+w,y+h,x,y+h],p,a)}
let seed=98
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}

// Backlit living room
rect(0,0,1024,1024,grad('a95135','ffbb53',0,420))
rect(340,0,480,355,'8d402d')
rect(355,0,448,350,grad('ffbd45','fff9b3',0,240))
oval(550,185,115,115,'fffcc6')
for(let y=-20;y<260;y+=53){
 rect(355,y,448,21,'e67b2b',.56)
 rect(355,y+19,448,4,'ffdf76')
}
for(const x of [392,754])rect(x,0,4,290,'b05329',.48)
for(const x of [0,846]){
 rect(x,0,205,400,grad('77313a','c75732',0,330))
 for(let i=x;i<x+205;i+=55)path(`${i} 0 ${i+20} 0 ${i+46} 330 ${i+6} 330`,'6c2334',0,ink,.42)
}
rect(0,473,1024,550,grad('9a4630','ffac4c',472,674))
for(let y=505;y<750;y+=54)rect(0,y,1024,4,'753035',.5)
for(let x=-800;x<1900;x+=260)line(`${(x+512)/2} 478 ${x} 710`,'773234',4)
rect(50,421,924,116,'4a2330')
const sofa=grad('65968a','214053',207,455)
for(let x of [-75,300,676]){
 path(`${x} 429 ${x} 267  Q${x} 207 ${x+50} 207 ${x+314} 207 Q${x+372} 207 ${x+372} 265 ${x+372} 429`,sofa,8,'342330')
 line(`${x+9} 288 Q${x+4} 217 ${x+54} 217 ${x+308} 217`,'b3b680',7)
 oval(x+185,302,10,9,'31515b')
}
path('0 368 Q31 357 72 362 965 362 Q1010 366 1024 380 1024 500 0 500',grad('688f80','213549',365,451),9,'302133')
line('0 403 1024 403','345262',6)
for(let x of [234,623])line(`${x} 363 ${x-8} 404 ${x-8} 495`,'302638',6)
function cushion(d:string,c:string,w=0){
 const pts=curve(d).map((v,i)=>v+(i%2?66:(+d.split(' ')[0]<500?-99:106)))
 poly(pts,c)
 if(w)stroke([...pts,...pts.slice(0,2)],'733332',w)
}
cushion('30 271 Q76 174 66 126 Q155 178 245 158 Q216 241 266 318 78 344','c47337',7)
cushion('106 168 206 193 213 270 126 250','e9a452')
cushion('130 192 182 206 190 246 143 231','bf5429')
cushion('867 324 Q837 219 786 182 Q870 185 938 120 Q937 192 1015 262 948 345','c47337',7)
cushion('825 198 923 154 971 259 872 296','e9a452')
cushion('850 207 915 179 943 248 881 270','b9482e')
// Shafts through the blinds
for(let i=0;i<3;i++)poly([377+i*145,0,493+i*145,0,321+i*145,585,162+i*145,585],'ffd45e',.14)
for(let i=0;i<125;i++)oval(rand()*1024,rand()*532,rand()*2.9+1,rand()*3+1,'ffeb98',0,.66)

// Warm reflected light
for(let j=0;j<550*S;j++){
 const strength=.32*Math.exp(-(((j/S-215)/215)**2))
 for(let x=0;x<N;x++){
  const a=strength*Math.exp(-(((x/S-550)/240)**2))
  const i=(j*N+x)*3
  buf[i]+=a*(255-buf[i]);buf[i+1]+=a*(180-buf[i+1]);buf[i+2]+=a*(75-buf[i+2])
 }
}
// Woven rug with stepped diamond border
rect(0,555,1024,469,grad('c84a25','781d2c',560,1000))
for(const [y,h,c] of [[559,6,'ffaf45'],[577,5,'752033'],[591,6,'ffcb62'],[877,9,'ffce69'],[898,12,'492033'],[970,9,'472236'],[991,12,'ed8637'] ] as const)rect(0,y,1024,h,c)
rect(0,603,1024,263,grad('ffbc4c','e77332',615,880))
for(let x=-48;x<1150;x+=160){
 for(const [w,h,c] of [[78,32,'ffb342'],[48,23,'612034'],[22,11,'3f8381']] as const)
 poly([x-w,940,x,940-h,x+w,940,x,940+h],c)
}
for(let x=-40;x<1100;x+=68)poly([x,604,x+34,621,x+68,604],'bc4323')
for(let i=0;i<14500;i++){
 let y=560+rand()*464
 rect(rand()*1024,y,2+rand()*9,1+rand()*2,rand()<.5?'fff2ad':'863036',.115)
}
for(let y=565;y<1024;y+=6)rect(0,y,1024,1,'732535',.1)
function shadow(x:number,y:number,w:number,h:number){
 for(let i=7;i>=0;i--)oval(x,y,w+i*5,h+i*2,'60152b',0,.095)
 oval(x,y,w*.86,h*.8,'351227',0,.56)
}
shadow(225,720,243,49)
shadow(800,732,172,35)

// Sweeper and chassis
function brush(x:number,y:number){
 for(const [dx,dy] of [[-68,37],[47,60],[95,6]]){
  const u=x+dx,v=y+dy
  for(let k=-2;k<=2;k++){
   line(`${x} ${y} Q${u-dy*.4} ${v+dx*.16} ${u-k*dy*.108} ${v+k*dx*.084}`,ink,6)
  }
  line(`${x} ${y} ${x+dx*.52} ${y+dy*.52}`,ink,17)
  line(`${x} ${y} ${x+dx*.52} ${y+dy*.52}`,'778097',7)
 }
 oval(x,y,23,12,'4d5067',6)
 oval(x,y,10,5,'c6d3cf')
}
brush(350,742)
path('51 583 477 578 477 675 C470 768 75 781 51 678',grad('4d4961','1e1423',642,739),11)
path('44 550 485 550 485 657 C480 765 47 753 44 651',grad('f1e3c8','968998',655,723),10)
path('43 553 487 552 487 630 C486 735 41 727 43 628',grad('343145','0c101e',559,673),10)
path('48 573 Q98 611 180 613 178 693 Q73 680 48 638','4c485f')
path('191 617 245 622 217 695 186 694','3e394d')
path('233 696 261 623 276 622 250 698','2e3044')
ellipseTop()
function ellipseTop(){
 oval(265,548,222,77,grad('fffcdb','b8bac1',517,616),6)
 oval(265,541,208,66,grad('fffae1','ecdfca',502,595))
 oval(227,523,167,47,'835263',0,.4)
 oval(216,530,82,28,'414154',5)
 oval(216,522,81,26,'e7d9bf',5)
 oval(216,519,61,17,'655660')
 oval(216,517,55,15,'ff6b26')
 oval(217,514,39,9,'ffe868')
 line('327 592 Q392 585 423 566','918594',5)
 for(let i=0;i<5;i++)line(`${82+i*17} ${552+i*4} ${86+i*17} ${545+i*4}`,'716577',5)
}
// Cyan scowl
for(const d of ['278 618 Q317 620 382 650 C368 690 289 683 278 618','404 650 469 594 C476 653 438 682 404 650']){
 path(d,'046983',10,'08384a')
 path(d,grad('32faff','03addb',629,684))
}
path('288 624 370 652 Q319 654 288 624','dbffff')
path('415 649 465 605 Q453 640 415 649','d6ffff')
line('269 609 Q309 608 384 644',ink,12)
line('401 643 469 587',ink,12)
line('430 691 Q459 681 473 667','fff6ca',5)
oval(76,638,8,7,'ef6329',3)
// Sheriff star
function star(x:number,y:number,r:number){
 const pts=[]
 for(let i=0;i<12;i++){
  const t=(i-3)*Math.PI/6,k=i%2?.55:1
  pts.push(x+r*k*Math.cos(t),y+r*k*Math.sin(t))
 }
 stroke([...pts,...pts.slice(0,2)],ink,12)
 poly(pts,grad('fff986','ef8515',y-r,y+r))
 for(let j=0;j<24;j+=4){
  const u=pts[j],v=pts[j+1]
  poly([x,y,u,v,pts[(j+2)%24],pts[(j+3)%24]],'b94b1b')
  oval(u,v,7,7,'ffcd39',4)
 }
 oval(x,y,24,24,'ffdf51',4,1,'823315')
 oval(x,y,16,16,'e27c14')
 oval(x-5,y-6,8,6,'fff695')
}
star(139,641,64)

// Stetson with rolled brim, leather band and brass concho
path('20 373 C78 394 151 411 218 408 Q421 415 513 488 Q487 535 335 526 C192 522 45 505 20 373',grad('773527','321626',405,510),11)
path('99 415 C127 375 134 258 185 243 C219 232 237 260 267 262 C309 264 348 225 373 285 Q395 337 396 451 Q285 496 99 415',grad('f99a37','893322',251,438,.055),11)
path('124 402 Q165 237 204 251 C165 273 183 353 160 406','ffb547')
path('193 271 C229 260 254 311 322 273 Q270 348 193 271','813124')
path('338 265 Q378 266 385 391 364 387 Q366 305 338 265','ffd35b')
path('118 362 Q231 412 392 379 397 433 Q216 474 101 411',grad('652137','391528',367,431),8)
line('142 386 Q234 416 365 396','bf5525',4)
oval(322,407,22,25,'f3981b',5)
oval(323,404,14,17,'ffda4a')
oval(326,397,6,6,'fff6a6')
path('19 372 C54 378 90 432 250 423 C355 417 440 410 514 483 Q521 497 493 495 C371 469 257 476 167 473 C75 470 18 441 19 372',grad('f39a35','a33e21',413,479),11)
path('26 382 C111 466 225 416 364 431 Q432 436 496 482 C354 398 99 517 26 382','ffcd60')
path('35 406 Q64 447 143 454 Q66 456 35 406','7d3022')

// The outlaw
const wool=grad('ffffde','e5b689',379,735)
const teal=grad('48d4bd','176177',612,740)
path('676 337 858 294 Q868 391 886 465 Q900 519 877 550 Q892 563 882 580 Q909 596 898 613 C982 663 954 755 856 747 C796 740 771 741 693 748 C580 757 538 638 598 592 C635 563 670 628 725 604 Q700 590 714 567 Q695 561 700 538 Q694 516 702 501 Q682 414 676 337',wool,12)
path('855 347 Q864 413 881 471 Q892 531 866 551 882 567 870 582 896 597 888 620 Q944 686 871 727 C796 707 692 757 617 702 Q648 725 726 705 Q822 694 843 624 Q848 605 812 595 Q861 591 821 554 Q851 530 835 501','c38d78')
path('714 568 Q745 582 770 565 Q735 599 714 568','bd866c')
path('724 606 Q767 614 783 600 Q757 631 707 614','b6816a')
path('688 608 C645 603 623 560 587 602 C540 662 604 765 720 742 Q655 680 688 608',grad('51dbc4','106178',598,721),9)
path('580 650 Q583 578 642 601 Q595 594 580 650','adffd7')
path('586 673 Q624 722 696 717 711 740 Q621 745 586 673','15455b')
line('606 623 Q621 608 634 616','9ae7c7',6)
path('895 611 C1000 674 930 773 835 744 Q807 652 895 611',teal,9)
path('841 719 Q921 731 939 665 Q941 752 839 740','13435a')
line('718 741 Q765 735 835 744',ink,10)

line('899 614 Q870 616 857 606',ink,6)
line('873 550 Q862 558 843 558',ink,6)
line('881 581 Q861 589 840 581',ink,6)
// Knitted cuff
path('650 273 Q647 254 677 253 844 229 Q867 227 869 248 883 334 Q888 356 865 358 687 385 Q660 391 659 367',grad('fffedd','f4c398',275,385),11)
for(let i=0;i<15;i++){
 const x=665+13.7*i,y=265-2*i
 line(`${x} ${y} ${x+13} ${y+105}`,'dfa978',3)
}
path('657 300 869 269 872 291 660 322','14737b')
path('661 336 874 303 876 316 663 349','198785')
line('666 273 674 363','fffcd5',6)
line('682 263 831 241','ffffed',7)
// Eyes and lowered brows
path('687 399 747 450 Q685 493 687 399','ffffff',7)
path('761 451 845 386 Q844 492 761 451','ffffff',8)
oval(705,444,10,15,ink)
oval(783,447,12,14,ink)
path('673 389 Q708 396 752 455 Q700 429 673 389',ink,6)
path('757 454 Q797 400 856 377 Q826 418 757 454',ink,7)
oval(702,441,3,4,'ffffff')
oval(779,445,4,4,'ffffff')
line('755 422 747 412','a76852',4)
line('763 418 769 402','a76852',4)
// Bandana ends
const red=grad('ff5626','b60926',451,562)
path('876 485 Q920 422 996 423 Q965 498 890 500',red,10)
path('889 482 Q945 465 1007 523 Q964 544 889 517',red,10)
path('915 473 967 443 936 473','a31923')
path('922 493 Q964 500 986 519 930 510','ad1924')
oval(892,490,24,27,'e32b22',6)
path('689 470 Q726 482 776 469 Q825 453 883 458 Q907 484 889 513 C837 519 780 588 752 586 C733 583 681 519 689 470',red,10)
path('696 482 Q759 492 799 471 Q742 513 696 482','ff9a42')
path('703 509 Q750 544 839 488 Q795 526 729 551','a9132a')
path('764 573 Q792 534 875 501 Q813 530 764 573','850c26')
for(const [x,y] of [[729,503],[758,546],[785,497],[815,520],[847,480],[934,460],[957,514]]){
 path(`${x-7} ${y} ${x} ${y-7} ${x+7} ${y} ${x} ${y+7}`,'ffdf94')
 oval(x,y,2,2,'ca1d22')
}

// Dust caught in the crossfire
function puff(x:number,y:number,r:number){
 oval(x,y,r,r*.8,'ffda85',0,.85)
 oval(x-r*.88,y+r*.25,r*.68,r*.51,'ffda85')
 oval(x+r*.82,y+r*.4,r*.59,r*.4,'ffda85')
}
puff(35,709,32)
puff(92,744,17)
puff(984,726,32)
puff(932,754,11)
shadow(536,804,53,6)
line('328 808 Q382 824 447 800 Q490 785 505 780','ffd788',5)
line('384 834 Q440 830 457 808','ffe28e',4)
for(let i=0;i<21;i++){
 const t=i*6.28/21,x=534+Math.cos(t)*48,y=757+Math.sin(t)*37,r=12+rand()*11
 oval(x,y,r,r,'663239',4,1,'572834')
}
oval(534,757,57,46,'ad6741')
for(let i=0;i<18;i++){
 const t=i*6.28/18,x=534+Math.cos(t)*46,y=757+Math.sin(t)*36,r=11+rand()*9
 oval(x,y,r,r,y<752?'efaf62':'b56c4a')
}
for(let i=0;i<18;i++){
 let x=487+rand()*90,y=725+rand()*64
 line(`${x} ${y} Q${x+23} ${y-20} ${x+11} ${y+6}`,'864535',3)
}
line('478 750 Q436 718 490 734','703338',4)
line('540 712 C579 653 575 744 550 695','703338',4)
oval(515,749,16,22,'fffadb',4)
oval(551,746,17,23,'fffadb',4)
oval(508,746,7,10,ink)
oval(560,742,7,10,ink)
oval(535,780,8,10,ink)
path('492 701 Q488 662 510 676 Q517 686 492 701','81edf3',4)
oval(524,661,6,9,'83eaf2',3)

// Encode RGB PNG with horizontal differencing.
function chunk(name:string,data:Buffer){
 const block=Buffer.alloc(data.length+12)
 block.writeUInt32BE(data.length)
 block.write(name,4)
 data.copy(block,8)
 let crc=-1
 for(const byte of block.subarray(4,-4)){
  crc^=byte
  for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 block.writeUInt32BE(~crc>>>0,block.length-4)
 return block
}
function png(size:number){
 const header=Buffer.alloc(13),step=N/size
 header.writeUInt32BE(size); header.writeUInt32BE(size,4)
 header[8]=8; header[9]=2
 const data=Buffer.alloc(size*(1+3*size))
 let i=0
 for(let y=0;y<N;y+=step){
  data[i++]=1
  const prev=[0,0,0]
  for(let x=0;x<N;x+=step){
   for(let k=0;k<3;k++){
    let sum=0
    for(let dy=0;dy<step;dy++)for(let dx=0;dx<step;dx++)sum+=buf[((y+dy)*N+x+dx)*3+k]
    const value=Math.round(sum/(step*step))
    data[i++]=value-prev[k];prev[k]=value
   }
  }
 }
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(data,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
const dir=process.env.OUTPUT_DIR||'/output'
mkdirSync(dir,{recursive:true})
writeFileSync(join(dir,'entry.png'),png(1024))
