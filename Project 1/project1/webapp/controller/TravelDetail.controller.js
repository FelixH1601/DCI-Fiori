sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
  "use strict";

  return Controller.extend("project1.controller.TravelDetail", {
    onInit: function () {
      this.getOwnerComponent()
        .getRouter()
        .getRoute("TravelDetail")
        .attachPatternMatched(this.onRouteMatched, this);
    },

    onRouteMatched: function (oEvent) {
      const sId = oEvent.getParameter("arguments").travelId;
      this.getView().bindElement({
        path: "/Travels(" + sId + ")",
        parameters: {
          $expand: "customer($select=name),agency($select=name)",
        },
      });
    },
  });
});
