sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel"],
  (Controller, JSONModel) => {
    "use strict";

    return Controller.extend("project1.controller.TravelDetail", {
      onInit: function () {
        const oViewModel = new JSONModel({
          hasError: false,
          noData: false,
          loadedWithData: false,
          errorText: "",
        });

        this.getView().setModel(oViewModel, "view");

        this.getOwnerComponent()
          .getRouter()
          .getRoute("TravelDetail")
          .attachPatternMatched(this.onRouteMatched, this);
      },

      onRouteMatched: function (oEvent) {
        const sId = oEvent.getParameter("arguments").travelId;

        const oViewModel = this.getView().getModel("view");

        if (!this._isValidTravelId(sId)) {
          this.getView().unbindElement();
          if (oViewModel) {
            oViewModel.setData(
              {
                hasError: true,
                noData: false,
                loadedWithData: false,
                errorText: "Invalid travel ID.",
              },
              true,
            );
          }
          return;
        }
        this.getView().bindElement({
          path: "/Travels(" + sId + ")",
          parameters: {
            $expand: "customer,agency",
          },
          events: {
            dataReceived: this._onDataReceived.bind(this),
          },
        });
      },

      _onDataReceived: function (oEvent) {
        const oViewModel = this.getView().getModel("view");

        const oError = oEvent.getParameter("error");

        if (oError) {
          oViewModel.setProperty("/hasError", true);
          oViewModel.setProperty("/noData", false);
          oViewModel.setProperty("/loadedWithData", false);
          oViewModel.setProperty("/errorText", oError);
          return;
        }

        const oData = oEvent.getParameter("data");
        if (!oData) {
          oViewModel.setProperty("/hasError", false);
          oViewModel.setProperty("/noData", true);
          oViewModel.setProperty("/loadedWithData", false);
          oViewModel.setProperty("/errorText", "No Data");
          return;
        }

        oViewModel.setProperty("/hasError", false);
        oViewModel.setProperty("/noData", false);
        oViewModel.setProperty("/loadedWithData", true);
        oViewModel.setProperty("/errorText", "");
      },

      _isValidTravelId: function (sId) {
        if (typeof sId !== "string") {
          return false;
        }
        return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
          sId.trim(),
        );
      },

      onNavBack: function () {
        this.getOwnerComponent().getRouter().navTo("TravelList", {}, true);
      },
    });
  },
);
