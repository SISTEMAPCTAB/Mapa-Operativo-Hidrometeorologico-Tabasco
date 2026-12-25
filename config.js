window.MAP_CONFIG={
  sourceBase:"/Agente-Hidrometeorologico-Cloud",
  urls:{
    levels:"/Agente-Hidrometeorologico-Cloud/data/niveles/Ultimo_Corte/ultimo_resumen.json",
    rainConagua:"/Agente-Hidrometeorologico-Cloud/data/niveles/Lluvia_CONAGUA/ultimo_corte.json",
    climaConagua:"/Agente-Hidrometeorologico-Cloud/data/niveles/Clima_CONAGUA/ultimo_corte.json",
    sihRain:"/Agente-Hidrometeorologico-Cloud/data/sih_lluvia/latest.json",
    weather:"/Agente-Hidrometeorologico-Cloud/data/weatherlink/latest.json",
    weatherExtra:"/Agente-Hidrometeorologico-Cloud/data/weatherlink/extra_latest.json",
    goesLevels:"/Agente-Hidrometeorologico-Cloud/data/goes_conagua/niveles.json",
    goesRain:"/Agente-Hidrometeorologico-Cloud/data/goes_conagua/lluvia.json",
    fuente1:"/Agente-Hidrometeorologico-Cloud/data/latest/FUENTE1.txt",
    insivumehRain:"/Agente-Hidrometeorologico-Cloud/data/fuentes_publicas/insivumeh_automaticas.json",
    insivumehLevels:"/Agente-Hidrometeorologico-Cloud/data/fuentes_publicas/insivumeh_alto_hidro.json",
    publicSources:"/Agente-Hidrometeorologico-Cloud/data/fuentes_publicas/latest.json",
    ubicaciones:"/Agente-Hidrometeorologico-Cloud/data/catalogos/ubicacion_estaciones_lluvia.json",
    forecastMapping:"data/pronostico-smn-subcuencas.json",
    forecastGeojson:"data/subcuencas-smn.geojson"
  },
  // Escala SMN (fuente: Servicio Meteorológico Nacional): min es límite EXCLUSIVO.
  // Muy fuerte 50.1–75.0 · Intensa 75.1–150.0 · Torrencial 150.1–250.0 · Extraordinaria >250.0
  rainThresholds:[
    {min:250,level:4,label:"Extraordinaria",color:"#6a2ca0"},
    {min:150,level:3,label:"Torrencial",color:"#d62828"},
    {min:75,level:2,label:"Intensa",color:"#f28c00"},
    {min:50,level:1,label:"Muy fuerte",color:"#f2d600"},
    {min:0,level:0,label:"Menor a muy fuerte",color:"#9aa0a6"}
  ],
  rainDisplayMinMm:50,
  // Estaciones del reporte horario CONAGUA ubicadas en Chiapas (capa "Aguas arriba").
  // Las no listadas se tratan como Tabasco; antes todo el reporte se marcaba "Tabasco/Chiapas"
  // y Teapa/Puyacatengo caían en la capa de Chiapas/Guatemala.
  hourlyChiapasStations:["PEÑITAS","TAPILULA","PANTELHO","SUNUAPA","CHAPULTENANGO","SAN PEDRO NICHTACULUM","PLAYA DE CATAZAJA (EL CUYO)"],
  // Claves del boletín OCFS Frontera Sur (FUENTE1) → nombre de estación del mapa.
  fronteraSurCodes:{AFT2:"Puyacatengo",AFT3:"San Joaquín",AFT4:"Pueblo Nuevo",AFT5:"Gaviotas",AFT6:"El Muelle",AFT7:"Porvenir",AFT8:"Samaria",AFT12:"Salto de Agua",AFT13:"Macuspana",AFT14:"Oxolotán"},
  conaguaSubbasinsService:"https://sigagis.conagua.gob.mx/ArcGIS/rest/services/LocREPDA/MapServer/18/query",
  forecastBasins:{
    "Peñitas":{
      center:[17.444,-93.458],
      anchors:[[17.444,-93.458],[17.330,-93.520]]
    },
    "Malpaso":{
      center:[17.184,-93.600],
      anchors:[[17.184,-93.600],[16.900,-93.700],[16.760,-93.850]]
    },
    "Chicoasén":{
      center:[16.944,-93.096],
      anchors:[[16.944,-93.096],[16.780,-93.120]]
    },
    "La Angostura":{
      center:[16.401,-92.778],
      anchors:[[16.401,-92.778],[16.240,-92.690],[15.980,-92.650]]
    },
    "Bajo Grijalva-Ríos de la Sierra":{
      center:[17.565,-92.948],
      anchors:[[17.565,-92.948],[17.600,-92.820],[17.510,-93.120],[17.380,-92.750],[17.760,-92.600]]
    },
    "Usumacinta":{
      center:[17.430,-91.490],
      anchors:[[17.430,-91.490],[17.470,-91.420],[17.800,-91.530],[16.850,-91.050]]
    },
    "Presa Juan Sabines":{
      center:[16.270,-92.690],
      anchors:[[16.270,-92.690],[16.180,-92.720]]
    }
  },
  // Ubicaciones de referencia para el piloto. Se reemplazarán por coordenadas oficiales.
  // 30-nov-2026: estaciones hidrométricas de CONAGUA con coordenadas del catálogo oficial del SIH (claves SAMTB, GONTB, OXOTB, TAPTB, TEATB,
  // PUYTB, PICCP, PNVTB, GABTB, MACTB, SAACP, SPTTB, BDCTB, EMUTB, PLACP).
  stations:{
    // 8-dic-2026: lluvia del reporte horario y del boletín OCFS que no tenía coordenadas ("sin georreferencia"). Catálogo SIH-CONAGUA
    // (Chapultenango C07032, Sayula SAYCP, Peñitas PNTCP, Juan de Grijalva JDGCP, San Pedro SPTTB), Tapijulapa TAPTB y Río de Janeiro por la
    // localidad INEGI 070680052 (Pichucalco, Chis.; aproximada).
    // 24-dic-2026 (Gilberto: «sólo a las GOES faltantes que estén funcionando»): automáticas del boletín que sí reportan; coordenada de su plataforma
    // GOES (catálogo DCS de CONAGUA) o de la localidad INEGI (San Pedro Nichtalucum, Poblado C-11). Macayo margen izquierda: aproximada (su plataforma no trae coordenada).
    // 24-dic-2026 (Gilberto: «todas las GOES ... en el mapa con su icono aunque no tengas historial»): resto de automáticas del boletín. Plataforma GOES
    // (catálogo DCS de CONAGUA) cuando la hay; si no, localidad INEGI del mismo nombre (Paredón: 1ra. Sección, aproximada).
    "PEÑITAS":[17.471666,-93.479164],"MEZCALAPA":[17.954445,-93.31611],"EL MANGO":[18.11805,-92.98167],"DOS PATRIAS":[17.611668,-92.799446],
    "TAPILULA":[17.248333,-93.01361],"SUNUAPA":[17.493889,-93.24472],"FRANCISCO I. MADERO":[17.44139,-92.918335],"SAN JULIÁN":[18.036943,-92.8075],
    "TEPETITÁN":[17.840279,-92.33667],"TENOSIQUE":[17.471111,-91.435555],"BLASILLO":[18.046389,-93.97195],"OXIACAQUE":[18.21573,-92.94571],
    "TECOLUTA":[18.2515,-93.0192],"NUEVO XOCHIMILCO":[17.45483,-93.36854],"PANTELHO":[17.00666,-92.46958],"COMALCALCO":[18.26605,-93.22502],
    "DOS MONTES":[17.98687,-92.82622],"LOS ÍDOLOS":[18.26746,-92.66921],"TRES BRAZOS":[18.38985,-92.61216],"PARAÍSO":[18.39577,-93.21424],
    "PAREDON":[17.75843,-93.39372],"RÍO GONZÁLEZ":[18.23528,-92.82972],"PLAYA DE CATAZAJA (EL CUYO)":[17.72832,-92.01637],"LA PIGUA":[18.020418,-92.908157],"VÍA CORTA":[18.01774,-93.14434],"LOS AGAVES":[17.754723,-92.924446],"TASAJERO":[18.149166,-92.44278],   // Gilberto 24-dic: Vía Corta (río Samaria, GOES 1A544570, PROHTAB), Los Agaves (Jalapa, GOES 1A5245BE), Tasajero (Centla, GOES 15B515D0)
       // Puente La Pigua II, río Carrizal (Gilberto 24-dic; PHIT-CONAGUA; plataforma GOES Pigua 15DBD694 a ~47 m)
       // Playas de Catazajá (cabecera de Catazajá, INEGI 070160001), orilla de la laguna
    "PTE. SOLIDARIDAD":[17.815,-93.38333],"MACAYO MARGEN IZQUIERDA":[17.9585,-93.2795],"POSTA (PTE. LOS MONOS)":[17.980278,-92.976944],
    "SAN PEDRO NICHTACULUM":[17.03467,-92.72706],"SÁNCHEZ MAGALLANEZ":[18.176,-93.5152],"JONUTA (CIUDAD)":[18.090834,-92.13778],
    "JONUTA 2 (PUENTE)":[18.100555,-92.16722],"POBLADO C-11":[18.17392,-93.62591],"ZANAPA":[17.934168,-93.96861],"BALANCÁN":[17.756666,-91.53472],
    "CHAPULTENANGO":[17.333333,-93.1],"RIO DE JANEIRO":[17.49428,-93.10461],"Sayula Ostuacán":[17.425,-93.383333],
    "C.H. Peñitas Ostuacán":[17.445,-93.457778],"Juan de Grijalva Ostuacán":[17.364167,-93.381389],"San Pedro Balancán":[17.791667,-91.158333],
    "Tapijulapa Tacotalpa":[17.457,-92.779],
    "Samaria":[17.996944,-93.275556],"González":[17.975,-93.0],"Oxolotán":[17.380556,-92.75],
    "Tapijulapa":[17.456944,-92.778611],"Teapa":[17.566667,-92.966667],"Puyacatengo":[17.566667,-92.9375],
    "San Joaquín":[17.511944,-93.113889],"Pueblo Nuevo":[17.854167,-92.879167],"Gaviotas":[17.966667,-92.916667],
    "Porvenir":[17.98,-92.91],"Macuspana":[17.766667,-92.6],"Salto de Agua":[17.566667,-92.35],
    "San Pedro":[17.791667,-91.158333],"Boca del Cerro":[17.433333,-91.483333],
    // Referencias de localidad agregadas 2026-10-16; NO coordenadas instrumentales. Sustituir al tener las oficiales.
    "El Muelle":[17.98,-92.916667], // Malecón de Villahermosa sobre el río Grijalva.
    "OBSERVATORIO DE VILLAHERMOSA":[17.9870,-92.9310], // Cabecera de Villahermosa.
    // Puntos de localidad únicamente; NO coordenadas instrumentales de CONAGUA.
    "HUIMANGUILLO (INIFAP)":[17.8292,-93.3917],
    "EMILIANO ZAPATA (CHABLE)":[17.744,-91.765],
    // Nombres del boletín diario (estaciones automáticas); mismas referencias de localidad, NO instrumentales.
    "EMILIANO ZAPATA CHABLÉ":[17.744,-91.765],"PTE TONALA":[18.205,-94.135],"PUENTE TONALÁ":[18.205,-94.135],
    "PEÑITAS":[17.45,-93.46],"PLATANAR":[17.577778,-93.3875],"SAMARIA":[17.996944,-93.275556],
    "MACUSPANA":[17.766667,-92.6],"SALTO DE AGUA":[17.566667,-92.35],"OXOLOTÁN":[17.380556,-92.75],
    "TAPIJULAPA":[17.456944,-92.778611],"TEAPA":[17.566667,-92.966667],"PUYACATENGO":[17.566667,-92.9375],
    "SAN JOAQUÍN":[17.511944,-93.113889],"PUEBLO NUEVO":[17.854167,-92.879167],"BOCA DEL CERRO":[17.433333,-91.483333],
    "JUÁREZ PCIVILCHIAPAS":[17.604444,-93.195833], // Referencia: cabecera Juárez; NO coordenada instrumental WeatherLink.
    "AMATÁN PCIVILCHIAPAS":[17.35,-92.82],"PICHUCALCO PCIVILCHIAPAS":[17.51,-93.12],
    "CHAPULTENANGO PCIVILCHIAPAS":[17.33,-93.13],
    "MAYA BERRIOZABAL PCIVILCHIAPAS":[16.800278,-93.272778], // INEGI: cabecera de Berriozábal, sólo referencia de localidad; NO coordenada instrumental WeatherLink.
    "SALTO DE AGUA PCIVILCHIAPAS":[17.56,-92.33],
    "PALENQUE PCIVILCHIAPAS":[17.51,-91.98],"NAISA 1":[16.52,-90.19],
    "LAS CRUCES 2 (PETEN)":[16.65,-90.18],"SAN FRANCISCO":[16.80,-89.94],
    "El Tigre":[16.611410,-90.655150],"El Porvenir":[16.519581,-90.483911],
    "Machaquilá":[16.393860,-89.444400],"San Pedro Mactún":[16.9729,-89.9147],
    "San Agustín Chixoy":[16.069835,-90.425616],"Playa Grande":[15.968061,-90.746611],
    "Playa Grande Met (Ixcan)":[15.968061,-90.746611],"Santa María Cahabón":[15.6056,-89.8125],
    "Panzos PHC Altaverapaz":[15.3974,-89.64397],
    // INSIVUMEH: referencias de localidad (código INS17=Petén, INS16=Alta Verapaz); NO coordenadas instrumentales.
    "Bethel":[16.8770,-90.4930],"Mactún":[16.9729,-89.9147],"Chixoy Hidro":[16.069835,-90.425616]
  }
};