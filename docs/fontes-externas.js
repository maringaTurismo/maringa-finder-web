/* URLs preservadas da extensão Maringá Finder. */
window.FontesExternas = (() => {
  function buildOneWayUrls([trecho]) {
    if (!trecho) return null;

    const kayakUrl = `https://www.kayak.com.br/flights/${trecho.origem}-${trecho.destino}/${trecho.dataFormatada}`;
    const googleUrl = buildGoogleMultiCityUrl([trecho], 2);

    return { kayakUrl, googleUrl };
  }

  /**
   * Constrói URLs para 2 segmentos (Ida e Volta)
   */
  function buildRoundTripUrls(trechos) {
    const [trechoIda, trechoVolta] = trechos;
    
    const isRoundTrip = trechoIda && trechoVolta &&
                        trechoIda.origem === trechoVolta.destino &&
                        trechoIda.destino === trechoVolta.origem;

    if (!trechoIda) return null;
    
    if (!isRoundTrip) {
      console.log("2 segmentos detectados, mas não é Ida e Volta. Tratando como Múltiplos Destinos.");
      return buildMultiCityUrls(trechos);
    }
    
    const kayakUrl = `https://www.kayak.com.br/flights/${trechoIda.origem}-${trechoIda.destino}/${trechoIda.dataFormatada}/${trechoVolta.dataFormatada || ''}`;

    // Monta a query no formato que você mostrou:
    // flights from ORIG to DEST on YYYY-MM-DD return YYYY-MM-DD
    const googleQuery = `flights from ${trechoIda.origem} to ${trechoIda.destino} on ${trechoIda.dataFormatada} return ${trechoVolta.dataFormatada}`;
    const googleUrl = `https://www.google.com/travel/flights?q=${encodeURIComponent(googleQuery)}`;
    
    return { kayakUrl, googleUrl };
  }

  /**
   * Monta o parâmetro tfs do Google Flights com um registro por trecho.
   * Os números dos campos seguem o formato protobuf usado pelo Google Flights.
   */
  function buildGoogleMultiCityUrl(trechos, tipoViagem = 3) {
    const encoder = new TextEncoder();

    function encodeVarint(value) {
      const bytes = [];
      while (value > 127) {
        bytes.push((value & 127) | 128);
        value >>>= 7;
      }
      bytes.push(value);
      return bytes;
    }

    function encodeField(number, bytes) {
      return [...encodeVarint((number << 3) | 2), ...encodeVarint(bytes.length), ...bytes];
    }

    function encodeAirport(code) {
      return encodeField(2, encoder.encode(code));
    }

    const bytes = trechos.flatMap(({ origem, destino, dataFormatada }) =>
      encodeField(3, [
        ...encodeField(2, encoder.encode(dataFormatada)),
        ...encodeField(13, encodeAirport(origem)),
        ...encodeField(14, encodeAirport(destino))
      ])
    );

    bytes.push(
      ...encodeField(8, [1]),          // Um passageiro adulto
      ...encodeVarint(9 << 3), 1,      // Classe econômica
      ...encodeVarint(19 << 3), tipoViagem      // Várias cidades
    );

    const binary = bytes.map(byte => String.fromCharCode(byte)).join("");
    const tfs = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `https://www.google.com/travel/flights/search?hl=pt-BR&tfs=${tfs}`;
  }

  /**
   * Constrói URLs para 2 ou mais segmentos (Múltiplos Destinos)
   */
  function buildMultiCityUrls(segmentos) {
    const trechos = segmentos.filter(Boolean);
    if (trechos.length === 0) return null;
    
    const kayakTrecho = trechos.map(t => `${t.origem}-${t.destino}/${t.dataFormatada}`).join("/");
    const kayakUrl = `https://www.kayak.com.br/flights/${kayakTrecho}`;

    const googleUrl = buildGoogleMultiCityUrl(trechos);

    return { kayakUrl, googleUrl };
  }

  function buildSkyscannerUrl(trechos) {
    const [ida, volta] = trechos;
    const retorno = trechos.length === 2 &&
      ida.origem === volta.destino && ida.destino === volta.origem;
    const params = new URLSearchParams({
      adultsv2: "1", cabinclass: "economy", childrenv2: ""
    });
    const base = "https://www.skyscanner.net";
    if (trechos.length === 1 || retorno) {
      const curta = data => data.slice(2).replaceAll("-", "");
      params.set("rtn", retorno ? "1" : "0");
      const dataVolta = retorno ? "/" + curta(volta.dataFormatada) : "";
      return `${base}/transport/flights/${ida.origem.toLowerCase()}/${ida.destino.toLowerCase()}/${curta(ida.dataFormatada)}${dataVolta}/?${params}`;
    }
    const caminho = trechos.map(t =>
      `${t.origem.toLowerCase()}/${t.dataFormatada}/${t.destino.toLowerCase()}`
    ).join("/");
    return `${base}/transport/d/${caminho}/?${params}`;
  }


  function buildDecolarUrl(trechos) {
    const base = "https://www.decolar.com/shop/flights/results/";
    const [ida, volta] = trechos;
    const retorno = trechos.length === 2 && ida.origem === volta.destino && ida.destino === volta.origem;
    const sufixo = "/1/0/0?from=SB";
    if (trechos.length === 1) return base + `oneway/${ida.origem}/${ida.destino}/${ida.dataFormatada}` + sufixo;
    if (retorno) return base + `roundtrip/${ida.origem}/${ida.destino}/${ida.dataFormatada}/${volta.dataFormatada}` + sufixo;
    return base + "multipledestinations/" +
      trechos.map(t => t.origem).join(",") + "/" + trechos.map(t => t.destino).join(",") + "/" +
      trechos.map(t => t.dataFormatada).join(",") + sufixo;
  }


return {urls(trechos){
 const u=trechos.length===1?buildOneWayUrls(trechos):trechos.length===2?buildRoundTripUrls(trechos):buildMultiCityUrls(trechos);
 return [{nome:'Google Flights',url:u.googleUrl},{nome:'Kayak',url:u.kayakUrl},{nome:'Decolar',url:buildDecolarUrl(trechos)},{nome:'Skyscanner',url:buildSkyscannerUrl(trechos)}];
}};
})();
