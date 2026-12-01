sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
  ],
  (Controller, JSONModel, MessageToast) => {
    "use strict";

    const ALLOWED_COUNTRIES = ["PT", "DE", "ES", "FR"];

    return Controller.extend("lesson4assignment.controller.View1", {
      onInit() {
        const oSuppliersModel = new JSONModel({ suppliers: [] });
        const oUiModel = new JSONModel({
          formHeading: "New supplier",
          editingSupplierId: "",
          totalSuppliers: 0,
          reviewCount: 0,
          notice: "",
          draft: this._createEmptyDraft(),
          validation: this._createEmptyValidation(),
        });

        this.getView().setModel(oSuppliersModel);
        this.getView().setModel(oUiModel, "ui");

        oSuppliersModel.attachRequestCompleted((oEvent) => {
          if (oEvent.getParameter("success") === false) {
            console.log("Failed to load suppliers data.");
            return;
          }
          this._updateMetrics();
        });

        const sDataUrl = sap.ui.require.toUrl(
          "lesson4assignment/model/suppliers.json",
        );
        oSuppliersModel.loadData(sDataUrl);
      },

      _createEmptyDraft() {
        return {
          supplierId: "",
          name: "",
          country: "PT",
          leadTimeDays: "",
          qualityScore: "",
          active: true,
        };
      },

      _createEmptyValidation() {
        return {
          supplierIdState: "None",
          supplierIdText: "",
          nameState: "None",
          nameText: "",
          countryState: "None",
          countryText: "",
          leadTimeDaysState: "None",
          leadTimeDaysText: "",
          qualityScoreState: "None",
          qualityScoreText: "",
        };
      },

      _resetForm(oUiModel) {
        oUiModel.setProperty("/formHeading", "New supplier");
        oUiModel.setProperty("/editingSupplierId", "");
        oUiModel.setProperty("/draft", this._createEmptyDraft());
        oUiModel.setProperty("/validation", this._createEmptyValidation());
      },

      _parseStrictInteger(vValue) {
        if (typeof vValue === "number") {
          return Number.isInteger(vValue) ? vValue : NaN;
        }
        const sRaw = String(vValue ?? "").trim();
        if (!/^-?\d+$/.test(sRaw)) {
          return NaN;
        }
        return Number(sRaw);
      },

      _validateDraft(oDraft, aSuppliers, sEditingId) {
        const oUiModel = this.getView().getModel("ui");
        const oValidation = this._createEmptyValidation();
        let bAllValid = true;

        const sId = (oDraft.supplierId || "").trim().toUpperCase();
        const sName = (oDraft.name || "").trim();
        const sCountry = (oDraft.country || "").trim();
        const nLead = this._parseStrictInteger(oDraft.leadTimeDays);
        const nScore = this._parseStrictInteger(oDraft.qualityScore);

        if (!sEditingId) {
          const bFormatOk = /^SUP-\d{3}$/.test(sId);
          const bDuplicate = aSuppliers.some(
            (oItem) => oItem.supplierId === sId,
          );

          if (!bFormatOk) {
            oValidation.supplierIdState = "Error";
            oValidation.supplierIdText =
              "Use format SUP- followed by 3 digits (e.g. SUP-105).";
            bAllValid = false;
          } else if (bDuplicate) {
            oValidation.supplierIdState = "Error";
            oValidation.supplierIdText = "Supplier ID must be unique.";
            bAllValid = false;
          }
        }

        if (sName.length < 3 || sName.length > 80) {
          oValidation.nameState = "Error";
          oValidation.nameText =
            "Company name must be 3 to 80 characters after trimming spaces.";
          bAllValid = false;
        }

        if (!ALLOWED_COUNTRIES.includes(sCountry)) {
          oValidation.countryState = "Error";
          oValidation.countryText = "Select one of PT, DE, ES, or FR.";
          bAllValid = false;
        }

        if (Number.isNaN(nLead) || nLead < 0 || nLead > 90) {
          oValidation.leadTimeDaysState = "Error";
          oValidation.leadTimeDaysText =
            "Lead time must be a whole number from 0 through 90.";
          bAllValid = false;
        }

        if (Number.isNaN(nScore) || nScore < 1 || nScore > 5) {
          oValidation.qualityScoreState = "Error";
          oValidation.qualityScoreText =
            "Quality score must be a whole number from 1 through 5.";
          bAllValid = false;
        }

        oUiModel.setProperty("/validation", oValidation);
        return bAllValid;
      },

      onSelectSupplier(oEvent) {
        const oContext = oEvent.getSource().getBindingContext();
        if (!oContext) {
          return;
        }

        const oSupplier = oContext.getObject();
        const oUiModel = this.getView().getModel("ui");

        oUiModel.setProperty(
          "/formHeading",
          `Edit supplier (${oSupplier.supplierId})`,
        );
        oUiModel.setProperty("/editingSupplierId", oSupplier.supplierId);
        oUiModel.setProperty("/draft", Object.assign({}, oSupplier));
        oUiModel.setProperty("/validation", this._createEmptyValidation());
      },

      onCancelSupplier() {
        const oUiModel = this.getView().getModel("ui");
        this._resetForm(oUiModel);
        MessageToast.show("Editor cleared; returned to New supplier mode.");
      },

      onSaveSupplier() {
        const oSuppliersModel = this.getView().getModel();
        const oUiModel = this.getView().getModel("ui");

        const oDraft = oUiModel.getProperty("/draft") || {};
        const aSuppliers = (
          oSuppliersModel.getProperty("/suppliers") || []
        ).slice();
        const sEditingId = oUiModel.getProperty("/editingSupplierId");

        if (!this._validateDraft(oDraft, aSuppliers, sEditingId)) {
          MessageToast.show("Please fix the highlighted fields.");
          return;
        }

        const sFinalId = sEditingId
          ? sEditingId
          : (oDraft.supplierId || "").trim().toUpperCase();

        const oRecord = {
          supplierId: sFinalId,
          name: (oDraft.name || "").trim(),
          country: (oDraft.country || "").trim(),
          leadTimeDays: this._parseStrictInteger(oDraft.leadTimeDays),
          qualityScore: this._parseStrictInteger(oDraft.qualityScore),
          active: Boolean(oDraft.active),
        };

        if (sEditingId) {
          const iIndex = aSuppliers.findIndex(
            (oItem) => oItem.supplierId === sEditingId,
          );
          if (iIndex > -1) {
            aSuppliers[iIndex] = oRecord;
          }
          MessageToast.show(`Updated supplier ${sFinalId} in current session.`);
        } else {
          aSuppliers.push(oRecord);
          MessageToast.show(`Added supplier ${sFinalId} to current session.`);
        }

        oSuppliersModel.setProperty("/suppliers", aSuppliers);
        this._resetForm(oUiModel);
        this._updateMetrics();
      },

      onDeleteSupplier(oEvent) {
        const oContext = oEvent.getSource().getBindingContext();
        if (!oContext) {
          return;
        }

        const oModel = oContext.getModel();
        const oSupplier = oContext.getObject();
        const sPath = oContext.getPath();
        const iIndex = parseInt(sPath.split("/").pop(), 10);

        const aSuppliers = (oModel.getProperty("/suppliers") || []).slice();
        if (iIndex > -1 && iIndex < aSuppliers.length) {
          aSuppliers.splice(iIndex, 1);
          oModel.setProperty("/suppliers", aSuppliers);

          const oUiModel = this.getView().getModel("ui");
          if (
            oSupplier &&
            oUiModel.getProperty("/editingSupplierId") === oSupplier.supplierId
          ) {
            this._resetForm(oUiModel);
          }

          this._updateMetrics();
          MessageToast.show(
            `Removed supplier ${oSupplier ? oSupplier.supplierId : ""} from current session.`,
          );
        }
      },

      formatReviewText(iScore, iLeadTimeDays, bActive) {
        const nScore = Number(iScore);
        const nLeadTime = Number(iLeadTimeDays);
        const bIsActive = Boolean(bActive);
        if (nScore < 3 || nLeadTime > 14 || !bIsActive) {
          return "Needs review";
        }
        return "OK";
      },

      formatReviewState(iScore, iLeadTimeDays, bActive) {
        const nScore = Number(iScore);
        const nLeadTime = Number(iLeadTimeDays);
        const bIsActive = Boolean(bActive);
        if (nScore < 3 || nLeadTime > 14 || !bIsActive) {
          return "Warning";
        }
        return "Success";
      },

      _updateMetrics() {
        const oSuppliersModel = this.getView().getModel();
        const oUiModel = this.getView().getModel("ui");
        if (!oSuppliersModel || !oUiModel) {
          return;
        }

        const aSuppliers = oSuppliersModel.getProperty("/suppliers") || [];
        const iTotal = aSuppliers.length;
        const iReview = aSuppliers.filter((oSupplier) => {
          const nScore = Number(oSupplier.qualityScore);
          const nLeadTime = Number(oSupplier.leadTimeDays);
          const bIsActive = Boolean(oSupplier.active);

          return nScore < 3 || nLeadTime > 14 || !bIsActive;
        }).length;

        oUiModel.setProperty("/totalSuppliers", iTotal);
        oUiModel.setProperty("/reviewCount", iReview);
        oUiModel.setProperty(
          "/notice",
          iReview > 0
            ? `${iReview} supplier(s) require review (inactive, lead time > 14 days, or quality score < 3).`
            : "All suppliers meet the criteria.",
        );
      },
    });
  },
);
