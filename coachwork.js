import { BoxGeometry, TorusGeometry } from 'three'

const ink=0x171526, ivory=0xffefcf, gold=0xffb52b, silver=0xffffff

// Vehicles share the original wheelbase, suspension and wet paint materials.
export function coachwork(world,{add,box,oval,shell,paint,chrome,glass,lamp,headlight}) {
  const sides=[-1,1]
  function ring(radius,width,color,x,y,z) {
    add(new TorusGeometry(radius,width,6,32),color,x,y,z)
  }
  function jewel(x,y,z,r) {
    oval(r*1.24,r*1.24,.05,silver,x,y,z,chrome)
    oval(r,r,.055,z>0 ? 0xdf1809 : ivory,x,y,z+Math.sign(z)*.027,z>0 ? lamp : headlight)
  }
  box(1.37,.17,3.18,0,ink,0,.286,0)

  if(world===1) {
    // The bed, cab, lights and cargo are all built on the same square grid.
    const jade=0x009b99, tomato=0xff5e37
    box(1.6,.58,3.5,0,jade,0,.63,0,paint)
    box(1.56,.54,1.38,0,0x163352,0,1.19,-.4,glass)
    box(1.76,.18,1.56,0,gold,0,1.55,-.4,paint)
    box(1.52,.07,1.26,0,ivory,0,1.675,-.4)
    box(.08,.54,.06,0,jade,0,1.19,.29)
    for(let i=0;i<3;i++) box(.698,.054,.04,0,ink,0,.528+i*.119,-1.757)
    box(1.6,.45,.16,0,tomato,0,.95,1.68,paint)
    box(1.22,.09,.04,0,ink,0,1.04,1.78)
    for(let i=-2;i<=2;i++) box(.195,.19,.04,0,[ivory,jade,gold,ink,ivory][i+2],i*.215,.806,1.785)
    for(const s of sides) {
      for(const z of [-1.04,.24]) box(.12,.56,.14,0,gold,s*.75,1.19,z)
      for(const z of [-1.21,1.21]) box(.31,.17,.94,0,ink,s*.775,.778,z)
      box(.17,.28,1.34,0,tomato,s*.716,1.04,1.01,paint)
      box(.52,.52,.52,0,s===1 ? gold : 0x1568bf,s*.294,1.18,.83)
      box(.092,.536,.536,0,s===1 ? ivory : 0x52aac6,s*.294,1.18,.83)
      box(.24,.4,.11,0,ink,s*.69,.75,1.784)
      box(.165,.165,.04,0,0xf91212,s*.69,.832,1.854,lamp)
      box(.165,.13,.04,0,gold,s*.69,.657,1.854)
      box(.31,.24,.1,0,ivory,s*.58,.68,-1.76,headlight)
      box(1.86,.18,.18,0,ink,0,.39,s*1.77)
      box(.19,.16,.07,0,tomato,s*.89,1.15,-.83)
    }
  } else if(world===2) {
    const mint=0x45dec2, blush=0xff949a
    add(shell([[.23,.66,-1.51,1.58],[.39,.82,-1.77,1.8],[.72,.84,-1.82,1.8],
      [.94,.76,-1.41,1.54],[.96,0,0,0]]),mint,0,0,0,paint)
    box(1.35,.1,1.48,.05,0x763a43,0,.97,.17)
    add(new BoxGeometry(1.39,.43,.045).rotateX(.34),0x6daaa9,0,1.174,-.49,glass)
    box(1.44,.038,.057,.015,silver,0,1.38,-.417,chrome)
    ring(.152,.016,0x743420,-.328,1.091,-.214)
    box(.295,.029,.03,.012,silver,-.328,1.091,-.214,chrome)
    box(.581,.188,.09,.04,0x553239,0,.586,-1.8)
    box(1.65,.093,.122,.04,silver,0,.41,1.784,chrome)
    for(const s of sides) {
      add(new BoxGeometry(.04,.44,.05).rotateX(.34),silver,s*.694,1.174,-.49,chrome)
      box(.204,.038,.05,.01,silver,s*.789,1.046,-.441,chrome)
      box(.55,.41,.19,.085,blush,s*.332,1.146,.65)
      box(.366,.174,.17,.078,ivory,s*.332,1.37,.66)
      oval(.2,.31,.8,ivory,s*.724,.666,1.024,paint)
      oval(.2,.32,.72,ivory,s*.724,.658,-1.07,paint)
      oval(.103,.078,.073,mint,s*.874,1.056,-.441,paint)
      jewel(s*.675,.652,1.75,.104)
      jewel(s*.646,.702,-1.735,.137)
      oval(.2,.063,.029,0x1d7f63,s*.23,.66,1.82)
    }
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4
      oval(.081,.074,.048,i%2 ? blush : ivory,.126*Math.cos(a),.674+.107*Math.sin(a),1.85)
    }
    oval(.081,.078,.052,gold,0,.674,1.876)
  } else if(world===3) {
    const indigo=0x1645a1
    box(1.79,.58,3.64,.15,indigo,0,.592,0,paint)
    add(shell([[.82,.81,-1.25,1.4],[1.274,.62,-.52,.62]]),0x103850,0,0,0,glass)
    box(1.304,.068,1.22,.028,indigo,0,1.28,.05,paint)
    box(1.68,.243,.07,.027,ink,0,.677,1.817)
    box(1.89,.072,.3,.028,ivory,0,1.113,1.606,paint)
    box(1.83,.08,.28,.018,ink,0,.276,1.694)
    for(const s of sides) {
      box(.06,.262,.158,.014,ink,s*.55,.99,1.6)
      box(.047,.214,.406,.02,0xff3d1f,s*.922,1.103,1.594,paint)
      for(const x of [.444,.678]) jewel(s*x,.678,1.84,.081)
      box(.38,.109,.081,.033,ivory,s*.587,.681,-1.809,headlight)
      oval(.11,.092,.153,ink,s*.641,.371,1.789)
      ring(.092,.014,silver,s*.641,.371,1.916)
      for(let j=0;j<3;j++) {
        add(new TorusGeometry(.141-.034*j,.011,4,18,Math.PI*1.32).rotateY(s*Math.PI/2),
          ivory,s*.898,.644,-.422+j*.28)
        add(new TorusGeometry(.072,.012,4,14,Math.PI).rotateZ(.33).rotateX(-Math.PI/2),
          0x77c9ee,s*(.24+j*.16),.882,1.476)
      }
    }
    oval(.183,.102,.018,ivory,0,.674,1.856)
    oval(.083,.084,.013,0xff391e,0,.674,1.878)
  } else if(world===4) {
    const ebony=0x141717
    box(1.26,.683,3.19,.13,ebony,0,.644,0,paint)
    box(1.3,.529,1.56,.079,0x143733,0,1.299,.492,glass)
    box(1.49,.18,1.946,.077,gold,0,1.603,.46,paint)
    box(1.436,.18,1.872,.085,ebony,0,1.681,.457,paint)
    box(1.325,.115,1.842,.046,gold,0,.988,.537)
    box(.572,.54,.13,.057,gold,0,.682,-1.59)
    for(let i=-3;i<=3;i++) box(.034,.401,.022,.009,ebony,i*.063,.682,-1.657)
    for(const s of sides) {
      box(.071,.594,.085,.026,gold,s*.626,1.256,1.23)
      box(.064,.544,.064,.022,gold,s*.626,1.256,-.24)
      box(.266,.105,2.77,.035,gold,s*.752,.332,0)
      for(const z of [-1.14,1.14]) oval(.197,.145,.594,ebony,s*.748,.733,z,paint)
      jewel(s*.736,.67,1.719,.105)
      jewel(s*.641,.834,-1.704,.151)
      ring(.126,.012,gold,s*.445,.677,1.596)
      ring(.067,.017,gold,s*.445,.677,1.604)
    }
    ring(.345,.099,ink,0,.774,1.692)
    ring(.353,.027,gold,0,.774,1.79)
    oval(.285,.285,.12,ebony,0,.774,1.694,paint)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      ring(.051,.013,gold,.206*Math.cos(a),.774+.206*Math.sin(a),1.802)
    }
    ring(.109,.033,gold,0,.774,1.818)
    oval(.088,.088,.06,0x0ccba4,0,.774,1.825,paint)
  } else if(world===5) {
    const red=0xff261e, blue=0x1548db
    box(.896,.548,3.62,.043,ivory,0,.549,0,paint)
    box(1.734,.419,1.487,.03,ink,0,.449,0)
    box(1.885,.086,.36,0,blue,0,.249,-1.702)
    box(.241,.028,1,.008,red,0,.822,-1.28,paint)
    oval(.412,.359,.873,0x172b52,0,.816,-.073,glass)
    box(.57,.423,.874,.053,red,0,.861,.833,paint)
    box(.124,.537,.192,0,ink,0,1.048,1.546)
    box(1.9,.26,.267,0,ink,0,1.29,1.56)
    for(const [x,w,color] of [[-.742,.34,blue],[-.444,.19,ivory],[-.006,.626,red],[.46,.24,gold],[.791,.342,ivory]]) {
      box(w,.196,.274,0,color,x,1.29,1.56)
    }
    for(const s of sides) {
      box(.38,.385,1.421,0,s>0 ? blue : red,s*.656,.465,0,paint)
      box(.055,.435,.521,0,ivory,s*.943,1.276,1.546)
      box(.532,.16,.172,.022,ivory,s*.59,.347,-1.745,headlight)
      box(.292,.098,.048,0,red,s*.213,.703,1.827,lamp)
      box(.39,.119,.125,0,ink,s*.223,.489,1.821)
    }
    for(let i=-3;i<=3;i++) box(.043,.165,.264,0,ink,i*.173,.256,1.732)
  } else {
    const plum=0x92235d, coral=0xff7052
    add(shell([[.24,.548,-1.57,1.451],[.473,.827,-1.855,1.756],[.723,.83,-1.763,1.727],
      [.94,.715,-1.24,1.31],[.969,0,.08,.08]]),plum,0,0,0,paint)
    oval(.642,.56,1.124,0x30485e,0,.887,.031,glass)
    oval(.404,.093,.751,coral,0,1.385,.062,paint)
    for(const s of sides) {
      add(shell([[.342,.127,-1.238,1.63],[.739,.162,-1.61,1.813],[1.007,.122,-.3,1.774],
        [1.459,.056,1.33,1.689],[1.567,0,1.628,1.628]]),coral,s*.725,0,0,paint)
      add(new BoxGeometry(.042,.035,2.353).rotateX(-.11),gold,s*.873,.762,.485)
      oval(.055,.273,.045,0xff3b16,s*.724,1.116,1.756,lamp)
      jewel(s*.618,.686,-1.668,.117)
      oval(.161,.122,.31,silver,s*.566,.445,1.557,chrome)
      oval(.121,.088,.055,ink,s*.566,.446,1.833)
    }
    oval(.318,.197,.082,gold,0,.667,1.752)
    oval(.276,.164,.063,ivory,0,.667,1.799)
    oval(.071,.169,.049,ivory,.192,.513,1.818)
    for(let i=0;i<12;i++) {
      const a=i*Math.PI/6
      add(new BoxGeometry(.026,.012,.012).rotateZ(a),ink,.216*Math.cos(a),.667+.112*Math.sin(a),1.847)
    }
    add(new BoxGeometry(.025,.143,.022).rotateZ(.69),ink,-.046,.721,1.867)
    add(new BoxGeometry(.217,.021,.022).rotateZ(-.62),ink,.085,.61,1.867)
    oval(.036,.035,.02,gold,0,.668,1.891)
  }
}
