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
        const oRouter = this.getOwnerComponent().getRouter();
        oRouter
          .getRoute("TravelList")
          .attachPatternMatched(this._onRouteMatched, this);
      },

      _onRouteMatched: function () {
        const oTable = this.byId("travelsOverviewTable");
        const oBinding = oTable && oTable.getBinding("items");
        if (oBinding) {
          oBinding.refresh();
        }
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
        this._clearCreateValidationStates();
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
        const oFormData = oForm.getData();

        if (!this._validateCreateForm(oFormData)) {
          MessageBox.error("Please check the highlighted fields.");
          return;
        }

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

      _validateCreateForm: function (oFormData) {
        let bIsValid = true;

        const setFieldState = (sControlId, bFieldValid, sErrorText) => {
          const oControl = this.byId(sControlId);
          if (!oControl) {
            return;
          }
          if (bFieldValid) {
            oControl.setValueState("None");
            oControl.setValueStateText("");
          } else {
            oControl.setValueState("Error");
            oControl.setValueStateText(sErrorText);
            bIsValid = false;
          }
        };

        const sTravelNumber = (oFormData.travelNumber || "").trim();
        const sDescription = (oFormData.description || "").trim();
        const sDestination = (oFormData.destination || "").trim();

        setFieldState(
          "travelNumberInput",
          Boolean(sTravelNumber),
          "Travel number is required.",
        );
        setFieldState(
          "descriptionInput",
          Boolean(sDescription),
          "Description is required.",
        );
        setFieldState(
          "destinationInput",
          Boolean(sDestination),
          "Destination is required.",
        );

        const sIsoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
        const oStartDatePicker = this.byId("startDatePicker");
        const oEndDatePicker = this.byId("endDatePicker");

        const sStartDate = (oFormData.startDate || "").trim();
        const sEndDate = (oFormData.endDate || "").trim();

        const bStartFormatOk =
          sIsoDateRegex.test(sStartDate) &&
          (!oStartDatePicker ||
            typeof oStartDatePicker.isValid !== "function" ||
            oStartDatePicker.isValid());
        const bEndFormatOk =
          sIsoDateRegex.test(sEndDate) &&
          (!oEndDatePicker ||
            typeof oEndDatePicker.isValid !== "function" ||
            oEndDatePicker.isValid());

        setFieldState(
          "startDatePicker",
          bStartFormatOk,
          "Enter a valid start date (yyyy-MM-dd).",
        );
        setFieldState(
          "endDatePicker",
          bEndFormatOk,
          "Enter a valid end date (yyyy-MM-dd).",
        );

        if (bStartFormatOk && bEndFormatOk && sEndDate < sStartDate) {
          setFieldState(
            "endDatePicker",
            false,
            "End date cannot be earlier than start date.",
          );
        }

        const rawPrice = oFormData.totalPrice;
        const sPriceStr =
          rawPrice === null || rawPrice === undefined
            ? ""
            : String(rawPrice).trim();
        const nPrice = Number(sPriceStr);
        const bPriceValid =
          sPriceStr !== "" && Number.isFinite(nPrice) && nPrice >= 0;

        setFieldState(
          "totalPriceInput",
          bPriceValid,
          "Enter a valid price greater than or equal to 0.",
        );

        return bIsValid;
      },

      _clearCreateValidationStates: function () {
        const aFieldIds = [
          "travelNumberInput",
          "descriptionInput",
          "destinationInput",
          "startDatePicker",
          "endDatePicker",
          "totalPriceInput",
        ];

        aFieldIds.forEach((sId) => {
          const oControl = this.byId(sId);
          if (oControl) {
            oControl.setValueState("None");
            oControl.setValueStateText("");
          }
        });
      },
    });
  },
);
