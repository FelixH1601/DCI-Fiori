sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
  "use strict";

  return Controller.extend("project1.controller.TravelList", {
    onInit() {},

    onQueryChange: function () {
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
        // OData string literals escape an apostrophe by doubling it.
        const sSafeDestination = sDestination.replaceAll("'", "''");
        aFilters.push("contains(destination,'" + sSafeDestination + "')");
      }

      // 0 if empty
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

      // Changing OData V4 binding parameters triggers a fresh read.
      // undefined REMOVES the $filter when all filters are cleared.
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
  });
});
