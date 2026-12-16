sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
  ],
  (Controller, JSONModel, MessageBox, MessageToast) => {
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
            $expand: "customer,agency,bookings",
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

      onConfirmTravel: async function () {
        const oContext = this.getView().getBindingContext();
        if (!oContext) {
          return;
        }

        try {
          await oContext.setProperty("status", "Confirmed", "$direct", false);
          MessageToast.show("Travel confirmed");
        } catch (oError) {
          MessageBox.error(oError.message);
        }
      },

      onDeleteTravel: function () {
        const oContext = this.getView().getBindingContext();
        if (!oContext) {
          return;
        }

        const sTravelNumber = oContext.getProperty("travelNumber") || "";
        const sDestination = oContext.getProperty("destination") || "";

        MessageBox.confirm(
          `Are u sure you want to delete Travel ${sTravelNumber} to ${sDestination}`,
          {
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }

              try {
                await oContext.delete("$direct");
                this.getView().getModel().refresh();
                MessageToast.show("Travel deleted");
                this.getOwnerComponent().getRouter().navTo("TravelList");
              } catch (oError) {
                MessageBox.error(oError.message);
              }
            },
          },
        );
      },
    });
  },
);
