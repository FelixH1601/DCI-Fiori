sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Fragment",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
  ],
  (Controller, Fragment, JSONModel, MessageBox, MessageToast) => {
    "use strict";

    return Controller.extend("project1.controller.TravelList", {
      onInit() {
        const oForm = new JSONModel({
          travelNumber: "",
          description: "",
          destination: "",
          startDate: "",
          endDate: "",
          totalPrice: "",
          currency: "EUR",
          status: "Open",
        });
        this.getView().setModel(oForm, "form");
      },

      onQueryChange: function () {
        this._applyServerQuery();
      },

      onRefreshTable: function () {
        this._applyServerQuery();
      },

      onReset: function () {
        this.byId("destinationSearch").setValue("");
        this.byId("statusSelect").setSelectedKey("All");
        this.byId("sortSelect").setSelectedKey("travelNumber asc");
        this.byId("priceOperatorSelect").setSelectedKey("GE");
        this.byId("priceInput").setValue("");
        this._applyServerQuery();
      },

      _applyServerQuery: function () {
        const sDestination = this.byId("destinationSearch").getValue().trim();
        const sStatus = this.byId("statusSelect").getSelectedKey();
        const sOrderBy = this.byId("sortSelect").getSelectedKey();
        const sPriceOperatorKey = this.byId(
          "priceOperatorSelect",
        ).getSelectedKey();
        const sRawPrice = this.byId("priceInput").getValue().trim();

        const aFilters = [];

        if (sStatus !== "All") {
          aFilters.push("status eq '" + sStatus + "'");
        }

        if (sDestination) {
          const sSafeDestination = sDestination.replaceAll("'", "''");
          aFilters.push("contains(destination,'" + sSafeDestination + "')");
        }

        const fPrice = sRawPrice === "" ? 0 : Number(sRawPrice);
        const fSafePrice = Number.isFinite(fPrice) ? fPrice : 0;

        const mOperatorMap = {
          LT: "lt",
          LE: "le",
          EQ: "eq",
          GT: "gt",
          GE: "ge",
        };
        const sODataOp = mOperatorMap[sPriceOperatorKey] || "ge";
        aFilters.push("totalPrice " + sODataOp + " " + fSafePrice);

        const oTableBinding = this.byId("travelsOverviewTable").getBinding(
          "items",
        );

        oTableBinding.changeParameters({
          $filter: aFilters.length ? aFilters.join(" and ") : undefined,
          $orderby: sOrderBy,
        });
      },

      onSelectTravel: function (oEvent) {
        const oContext = oEvent.getSource().getBindingContext();
        const sId = oContext.getProperty("ID");
        this.getOwnerComponent().getRouter().navTo("TravelDetail", {
          travelId: sId,
        });
      },

      onOpenCreateDialog: async function () {
        if (!this._pCreateDialog) {
          this._pCreateDialog = Fragment.load({
            id: this.getView().getId(),
            name: "project1.fragment.CreateTravelDialog",
            controller: this,
          }).then((oDialog) => {
            this.getView().addDependent(oDialog);
            return oDialog;
          });
        }
        this._resetCreateForm();

        const oDialog = await this._pCreateDialog;
        oDialog.open();
      },

      onCloseCreateDialog: function () {
        this._resetCreateForm();

        if (this._pCreateDialog) {
          this._pCreateDialog.then((oDialog) => oDialog.close());
        }
      },

      _resetCreateForm: function () {
        const oForm = this.getView().getModel("form");

        oForm.setData({
          travelNumber: "",
          description: "",
          destination: "",
          startDate: "",
          endDate: "",
          totalPrice: "",
          currency: "EUR",
          status: "Open",
        });
      },

      /*       onSaveTravel: async function (oEvent) {
        const oModel = this.getView().getModel();
        const oForm = this.getView().getModel("form");
        const sTravelNumber = (oForm.getProperty("/travelNumber") || "").trim();
        const sDescription = (oForm.getProperty("/description") || "").trim();
        const sDestination = (oForm.getProperty("/destination") || "").trim();
        const sStartDate = oForm.getProperty("/startDate");
        const sEndDate = oForm.getProperty("/endDate");
        const sTotalPrice = oForm.getProperty("/totalPrice");
        const sCurrency = oForm.getProperty("/currency");
        const sStatus = oForm.getProperty("/status");

        const oListBinding = oModel.bindList("/Travels");

        try {
          const oContext = oListBinding.create({
            travelNumber: sTravelNumber,
            description: sDescription,
            destination: sDestination,
            startDate: sStartDate,
            endDate: sEndDate,
            totalPrice: Number(sTotalPrice).toFixed(2),
            currency: sCurrency,
            status: sStatus,
          });
          await oContext.created();
          this.onCloseCreateDialog();
          this.onQueryChange();
          MessageToast.show("Travel created");
        } catch (oError) {
          MessageBox.error(oError.message);
        }
      }, */

      onSaveTravel: async function () {
        const oForm = this.getView().getModel("form");

        const sTravelNumber = (oForm.getProperty("/travelNumber") || "").trim();
        const sDescription = (oForm.getProperty("/description") || "").trim();
        const sDestination = (oForm.getProperty("/destination") || "").trim();
        const sStartDate = oForm.getProperty("/startDate");
        const sEndDate = oForm.getProperty("/endDate");
        const sTotalPrice = oForm.getProperty("/totalPrice");
        const sCurrency = oForm.getProperty("/currency");
        const sStatus = oForm.getProperty("/status");

        const nPrice = Number(sTotalPrice);
        const sFormattedPrice =
          sTotalPrice !== "" &&
          sTotalPrice !== null &&
          sTotalPrice !== undefined &&
          Number.isFinite(nPrice)
            ? nPrice.toFixed(2)
            : sTotalPrice;

        const oTravelData = {
          travelNumber: sTravelNumber,
          description: sDescription,
          destination: sDestination,
          startDate: sStartDate,
          endDate: sEndDate,
          totalPrice: sFormattedPrice,
          currency: sCurrency,
          status: sStatus,
        };

        const oModel = this.getView().getModel();
        const oBinding = oModel.bindList("/Travels", null, null, null, {
          $$updateGroupId: "$direct",
        });

        let oNewContext;
        const onCompleted = async (oEvent) => {
          if (oEvent.getParameter("context") !== oNewContext) {
            return;
          }
          oBinding.detachCreateCompleted(onCompleted);
          try {
            if (oEvent.getParameter("success")) {
              await oNewContext.created();
              this.onRefreshTable();
              await this._setCreateDialogBusy(false);
              this.onCloseCreateDialog();
              MessageToast.show("Travel created");
            } else {
              await oNewContext.delete("$direct");
              MessageBox.error(
                "Could not create the Travel. Check your input.",
              );
            }
          } catch (oError) {
            MessageBox.error(oError.message);
          } finally {
            oBinding.destroy();
            await this._setCreateDialogBusy(false);
          }
        };

        this._setCreateDialogBusy(true);
        oBinding.attachCreateCompleted(onCompleted);
        try {
          oNewContext = oBinding.create(oTravelData, true);
        } catch (oError) {
          oBinding.detachCreateCompleted(onCompleted);
          oBinding.destroy();
          MessageBox.error(oError.message);
          await this._setCreateDialogBusy(false);
        }
      },

      _setCreateDialogBusy: function (bBusy) {
        if (!this._pCreateDialog) {
          return Promise.resolve();
        }
        return this._pCreateDialog.then((oDialog) => {
          oDialog.setBusy(bBusy);
        });
      },
    });
  },
);
