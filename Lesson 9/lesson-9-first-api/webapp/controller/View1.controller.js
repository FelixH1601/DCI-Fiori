sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel"],
  (Controller, JSONModel) => {
    "use strict";

    return Controller.extend("lesson9firstapi.controller.View1", {
      onInit() {
        const oModel = new JSONModel();
        this.getView().setModel(oModel);
        this.onLoadData();
      },

      async onLoadData() {
        const response = await fetch(
          "https://ddragon.leagueoflegends.com/cdn/16.22.1/data/en_US/champion.json",
        );
        const data = await response.json();
        const oModel = this.getView().getModel();
        oModel.setData(data);
        console.log(data);
      },
    });
  },
);
