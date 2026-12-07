
// Les années disponibles dans le jeu de données
const annees = ["2009", "2011", "2013", "2015", "2017", "2019", "2021"];

// Dimensions de la carte
const width = 960;
const height = 700;

// Sélectionner la carte SVG
const svg = d3.select("#map")
  .attr("viewBox", `0 0 ${width} ${height}`);

// Créer la projection cartographique
const projection = d3.geoConicConformal()
  .center([2.454071, 46.279229])
  .scale(2800)
  .translate([width / 2, height / 2]);

// Créer le générateur de chemins géographiques
const path = d3.geoPath().projection(projection);

// Sélectionner le tooltip
const tooltip = d3.select("#tooltip");

// Échelle de couleurs
const color = d3.scaleSequential(d3.interpolateBlues);

// Charger les deux fichiers de données
Promise.all([
  d3.csv("mesDonnees.csv"),
  d3.json("https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson")
])
.then(function([data, json]) {

  // Garder uniquement les données DEEE
  const cleanData = data.filter(function(row) {
    return row.L_TYP_REG_DECHET.trim() === "DEEE";
  });

  // Associer chaque département à ses valeurs pour toutes les années
  json.features.forEach(function(feature) {

    const codeDept = String(feature.properties.code).trim();

    // Créer un objet qui contiendra les valeurs par année
    const valeursParAnnee = {};

    annees.forEach(function(annee) {

      // Chercher la donnée correspondant au département et à l'année
      const match = cleanData.find(function(row) {
        const codeCSV = String(row.C_DEPT).trim();
        return codeCSV === codeDept && String(row.ANNEE).trim() === annee;
      });

      // Convertir le tonnage avec une virgule décimale en nombre
      valeursParAnnee[annee] = match
        ? parseFloat(String(match.TONNAGE_T).replace(",", "."))
        : 0;
    });

    // Ajouter les valeurs de toutes les années au département
    feature.properties.valeursParAnnee = valeursParAnnee;
  });

  // Afficher les données pour vérifier la jointure
  console.log("Nombre de données DEEE :", cleanData.length);
  console.log("Exemple de département :", json.features[0].properties);
  console.log("Valeurs par année :", json.features[0].properties.valeursParAnnee);

  // Dessiner la carte pour la première année
  drawMap("2009");

  // Fonction qui actualise la carte selon l'année sélectionnée
  function drawMap(annee) {

    // Récupérer les valeurs de l'année sélectionnée
    const valeurs = json.features
      .map(d => d.properties.valeursParAnnee[annee])
      .filter(v => Number.isFinite(v) && v > 0);

    // Calculer automatiquement les valeurs minimale et maximale
    const minValue = d3.min(valeurs) || 0;
    const maxValue = d3.max(valeurs) || 1;

    // Mettre à jour le domaine de l'échelle de couleurs
    color.domain([minValue, maxValue]);

    // Créer ou mettre à jour les départements
    svg.selectAll("path")
      .data(json.features)
      .join("path")
      .attr("class", "department")
      .attr("d", path)
      .transition()
      .duration(400)
      .style("fill", function(d) {
        const value = d.properties.valeursParAnnee[annee];
        return value > 0 ? color(value) : "#eeeeee";
      });

    // Ajouter les interactions sur les départements
    svg.selectAll(".department")

      // Afficher les informations au survol
      .on("mouseover", function(event, d) {

        const value = d.properties.valeursParAnnee[annee];

        tooltip
          .style("opacity", 1)
          .html(
            `<strong>${d.properties.nom}</strong><br>
             Année : ${annee}<br>
             Tonnage : ${d3.format(",.2f")(value)} tonnes`
          );
      })

      // Déplacer le tooltip avec la souris
      .on("mousemove", function(event) {
        tooltip
          .style("left", (event.pageX + 12) + "px")
          .style("top", (event.pageY - 15) + "px");
      })

      // Masquer le tooltip lorsque la souris quitte le département
      .on("mouseout", function() {
        tooltip.style("opacity", 0);
      });
  }

  // Gérer le changement d'année avec le slider
  d3.select("#slider").on("input", function() {

    const annee = annees[Number(this.value)];

    // Mettre à jour l'année affichée
    d3.select("#annee-label").text(annee);

    // Redessiner la carte
    drawMap(annee);
  });

})
.catch(function(error) {
  console.error("Erreur lors du chargement des données :", error);
});
