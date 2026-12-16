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

    return Controller.extend("project1.controller.TravelDetail", {
      onInit: function () {
        const oViewModel = new JSONModel({
          hasError: false,
          noData: false,
          loadedWithData: false,
          errorText: "",
        });

        const oBookingForm = new JSONModel({
          travel_ID: "",
          bookingNo: "",
          passenger: "",
          serviceType: "",
          provider: "",
          amount: "",
          currency: "EUR",
          status: "Reserved",
        });

        this._oEditingBookingContext = null;

        this.getView().setModel(oBookingForm, "bookingForm");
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

      _getOrCreateBookingDialog: function () {
        if (!this._pCreateBookingDialog) {
          this._pCreateBookingDialog = Fragment.load({
            id: this.getView().getId(),
            name: "project1.fragment.CreateBookingDialog",
            controller: this,
          }).then((oDialog) => {
            this.getView().addDependent(oDialog);
            return oDialog;
          });
        }
        return this._pCreateBookingDialog;
      },

      onOpenCreateBookingDialog: async function () {
        const oTravelContext = this.getView().getBindingContext();
        if (!oTravelContext) {
          return;
        }

        this._oEditingBookingContext = null;

        const oDialog = await this._getOrCreateBookingDialog();
        this._resetBookingForm();
        this._clearBookingValidationStates();

        const oBookingForm = this.getView().getModel("bookingForm");
        if (oBookingForm) {
          oBookingForm.setProperty(
            "/travel_ID",
            oTravelContext.getProperty("ID"),
          );
        }

        this._applyBookingDialogState(false);
        oDialog.setTitle("New Booking");
        oDialog.open();
      },

      onCloseCreateBookingDialog: function () {
        this._oEditingBookingContext = null;
        this._resetBookingForm();
        this._clearBookingValidationStates();

        if (this._pCreateBookingDialog) {
          this._pCreateBookingDialog.then((oDialog) => oDialog.close());
        }
      },

      onEditBooking: async function (oEvent) {
        const oBookingContext = oEvent.getSource().getBindingContext();
        if (!oBookingContext) {
          return;
        }

        this._oEditingBookingContext = oBookingContext;

        const oDialog = await this._getOrCreateBookingDialog();
        const oBookingForm = this.getView().getModel("bookingForm");
        const oTravelContext = this.getView().getBindingContext();

        this._clearBookingValidationStates();

        if (oBookingForm) {
          const vAmount = oBookingContext.getProperty("amount");
          oBookingForm.setData({
            travel_ID: oTravelContext
              ? oTravelContext.getProperty("ID") || ""
              : "",
            bookingNo: oBookingContext.getProperty("bookingNo") || "",
            passenger: oBookingContext.getProperty("passenger") || "",
            serviceType: oBookingContext.getProperty("serviceType") || "",
            provider: oBookingContext.getProperty("provider") || "",
            amount:
              vAmount !== undefined && vAmount !== null ? String(vAmount) : "",
            currency: oBookingContext.getProperty("currency") || "EUR",
            status: oBookingContext.getProperty("status") || "Reserved",
          });
        }

        this._applyBookingDialogState(true);
        oDialog.setTitle("Edit Booking");
        oDialog.open();
      },

      _applyBookingDialogState: function (bIsEditMode) {
        const bMasterEditable = !bIsEditMode;
        [
          "bookingNoInput",
          "passengerInput",
          "serviceTypeInput",
          "providerInput",
        ].forEach((sId) => {
          const oControl = this.byId(sId);
          if (oControl) {
            oControl.setEditable(bMasterEditable);
          }
        });

        const oAmountInput = this.byId("amountInput");
        if (oAmountInput) {
          oAmountInput.setEditable(true);
        }

        const oCurrencyInput = this.byId("bookingCurrencyInput");
        if (oCurrencyInput) {
          oCurrencyInput.setEditable(false);
        }

        const oStatusSelect = this.byId("bookingStatusSelect");
        if (oStatusSelect) {
          oStatusSelect.setEnabled(Boolean(bIsEditMode));
        }
      },

      _resetBookingForm: function () {
        const oBookingForm = this.getView().getModel("bookingForm");
        if (!oBookingForm) {
          return;
        }

        oBookingForm.setData({
          travel_ID: "",
          bookingNo: "",
          passenger: "",
          serviceType: "",
          provider: "",
          amount: "",
          currency: "EUR",
          status: "Reserved",
        });
      },

      onSaveBooking: async function () {
        const oBookingForm = this.getView().getModel("bookingForm");
        const oFormData = oBookingForm ? oBookingForm.getData() : {};

        if (this._oEditingBookingContext) {
          await this._saveEditedBooking(
            this._oEditingBookingContext,
            oFormData,
          );
          return;
        }

        const oTravelContext = this.getView().getBindingContext();
        if (!oTravelContext) {
          return;
        }

        if (!this._validateBookingForm(oFormData)) {
          MessageBox.error("Please check the highlighted fields.");
          return;
        }

        const sTravelId = oTravelContext.getProperty("ID");
        const sBookingNo = (oFormData.bookingNo || "").trim();
        const sPassenger = (oFormData.passenger || "").trim();
        const sServiceType = (oFormData.serviceType || "").trim();
        const sProvider = (oFormData.provider || "").trim();
        const sCurrency = (oFormData.currency || "EUR").trim();
        const sStatus = (oFormData.status || "Reserved").trim();

        const nAmount = Number(oFormData.amount);
        const sFormattedAmount = nAmount.toFixed(2);

        const oBookingData = {
          travel_ID: sTravelId,
          bookingNo: sBookingNo,
          passenger: sPassenger,
          serviceType: sServiceType,
          provider: sProvider,
          amount: sFormattedAmount,
          currency: sCurrency,
          status: sStatus,
        };

        const oModel = this.getView().getModel();
        const oBinding = oModel.bindList("/Bookings", null, null, null, {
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
              const oElementBinding = this.getView().getElementBinding();
              if (oElementBinding && !oModel.hasPendingChanges()) {
                oElementBinding.refresh();
              }
              await this._setCreateBookingDialogBusy(false);
              this.onCloseCreateBookingDialog();
              MessageToast.show("Booking created");
            } else {
              await oNewContext.delete("$direct");
              MessageBox.error(
                "Could not create the booking. Check your input.",
              );
            }
          } catch (oError) {
            MessageBox.error(oError.message);
          } finally {
            oBinding.destroy();
            await this._setCreateBookingDialogBusy(false);
          }
        };

        this._setCreateBookingDialogBusy(true);
        oBinding.attachCreateCompleted(onCompleted);

        try {
          oNewContext = oBinding.create(oBookingData, true);
        } catch (oError) {
          oBinding.detachCreateCompleted(onCompleted);
          oBinding.destroy();
          MessageBox.error(oError.message);
          await this._setCreateBookingDialogBusy(false);
        }
      },

      _saveEditedBooking: async function (oBookingContext, oFormData) {
        const sRawAmount =
          oFormData.amount === null || oFormData.amount === undefined
            ? ""
            : String(oFormData.amount).trim();
        const nAmount = Number(sRawAmount);
        const bAmountValid =
          sRawAmount !== "" && Number.isFinite(nAmount) && nAmount >= 0;

        const oAmountInput = this.byId("amountInput");
        if (oAmountInput) {
          if (bAmountValid) {
            oAmountInput.setValueState("None");
            oAmountInput.setValueStateText("");
          } else {
            oAmountInput.setValueState("Error");
            oAmountInput.setValueStateText(
              "Enter a valid amount greater than or equal to 0.",
            );
            MessageBox.error("Please check the highlighted fields.");
            return;
          }
        }

        const sStatus =
          oFormData.status === "Cancelled" ? "Cancelled" : "Reserved";
        const bStatusValid = sStatus === "Reserved" || sStatus === "Cancelled";
        const oStatusSelect = this.byId("bookingStatusSelect");
        if (oStatusSelect && oStatusSelect.getEnabled()) {
          if (bStatusValid) {
            oStatusSelect.setValueState("None");
            oStatusSelect.setValueStateText("");
          } else {
            oStatusSelect.setValueState("Error");
            oStatusSelect.setValueStateText(
              "Status must be Reserved or Cancelled.",
            );
            MessageBox.error("Please check the highlighted fields.");
            return;
          }
        }

        const sFormattedAmount = nAmount.toFixed(2);
        const sTargetStatus = bStatusValid
          ? sStatus
          : oBookingContext.getProperty("status") || "Reserved";

        try {
          await this._setCreateBookingDialogBusy(true);

          await oBookingContext.setProperty(
            "amount",
            sFormattedAmount,
            "$direct",
            false,
          );
          await oBookingContext.setProperty(
            "status",
            sTargetStatus,
            "$direct",
            false,
          );

          const oModel = this.getView().getModel();
          const oElementBinding = this.getView().getElementBinding();
          if (oElementBinding && oModel && !oModel.hasPendingChanges()) {
            oElementBinding.refresh();
          }

          await this._setCreateBookingDialogBusy(false);
          this.onCloseCreateBookingDialog();
          MessageToast.show("Booking updated");
        } catch (oError) {
          MessageBox.error(oError.message || "Could not update the booking.");
        } finally {
          await this._setCreateBookingDialogBusy(false);
        }
      },

      _setCreateBookingDialogBusy: function (bBusy) {
        if (!this._pCreateBookingDialog) {
          return Promise.resolve();
        }
        return this._pCreateBookingDialog.then((oDialog) => {
          oDialog.setBusy(bBusy);
        });
      },

      _validateBookingForm: function (oFormData) {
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

        const sBookingNo = (oFormData.bookingNo || "").trim();
        const sPassenger = (oFormData.passenger || "").trim();
        const sServiceType = (oFormData.serviceType || "").trim();
        const sProvider = (oFormData.provider || "").trim();

        setFieldState(
          "bookingNoInput",
          Boolean(sBookingNo) && sBookingNo.length <= 15,
          !sBookingNo
            ? "Booking number is required."
            : "Booking number must be at most 15 characters.",
        );
        setFieldState(
          "passengerInput",
          Boolean(sPassenger),
          "Passenger is required.",
        );
        setFieldState(
          "serviceTypeInput",
          Boolean(sServiceType),
          "Service type is required.",
        );
        setFieldState(
          "providerInput",
          Boolean(sProvider),
          "Provider is required.",
        );

        const rawAmount = oFormData.amount;
        const sAmount =
          rawAmount === null || rawAmount === undefined
            ? ""
            : String(rawAmount).trim();
        const nAmount = Number(sAmount);
        const bAmountValid =
          sAmount !== "" && Number.isFinite(nAmount) && nAmount >= 0;

        setFieldState(
          "amountInput",
          bAmountValid,
          "Enter a valid amount greater than or equal to 0.",
        );

        return bIsValid;
      },

      _clearBookingValidationStates: function () {
        const aFieldIds = [
          "bookingNoInput",
          "passengerInput",
          "serviceTypeInput",
          "providerInput",
          "amountInput",
          "bookingStatusSelect",
        ];

        aFieldIds.forEach((sId) => {
          const oControl = this.byId(sId);
          if (oControl) {
            oControl.setValueState("None");
            oControl.setValueStateText("");
          }
        });
      },

      onDeleteBooking: function (oEvent) {
        const oBookingContext = oEvent.getSource().getBindingContext();
        if (!oBookingContext) {
          return;
        }

        const sBookingNo = oBookingContext.getProperty("bookingNo") || "";
        const sPassenger = oBookingContext.getProperty("passenger") || "";
        const sLabel = [sBookingNo, sPassenger].filter(Boolean).join(" - ");

        MessageBox.confirm(
          sLabel
            ? `Are you sure you want to delete booking ${sLabel}?`
            : "Are you sure you want to delete this booking?",
          {
            onClose: async (sAction) => {
              if (sAction !== MessageBox.Action.OK) {
                return;
              }

              try {
                await oBookingContext.delete("$direct");

                const oModel = this.getView().getModel();
                const oElementBinding = this.getView().getElementBinding();
                if (oElementBinding && oModel && !oModel.hasPendingChanges()) {
                  oElementBinding.refresh();
                }

                MessageToast.show("Booking deleted");
              } catch (oError) {
                MessageBox.error(
                  oError.message || "Could not delete the booking.",
                );
              }
            },
          },
        );
      },
    });
  },
);
