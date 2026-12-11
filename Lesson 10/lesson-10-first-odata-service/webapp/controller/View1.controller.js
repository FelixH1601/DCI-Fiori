sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/ui/model/json/JSONModel"],
  (Controller, JSONModel) => {
    "use strict";

    return Controller.extend("lesson10firstodataservice.controller.View1", {
      onInit: function () {
        // Business records come from the default OData V4 model.
        // The named JSONModel contains only presentation state.
        const oViewModel = new JSONModel({
          hasSelection: false,
          showHint: true,
          loadedText: "Loading travels...",
        });

        this.getView().setModel(oViewModel, "view");
      },

      onListUpdateFinished: function () {
        // With growing enabled, this is the number CURRENTLY loaded,
        // not necessarily the total number on the backend.
        const iLoaded = this.byId("travelsTable").getItems().length;
        this.getView()
          .getModel("view")
          .setProperty(
            "/loadedText",
            "Currently displayed: " + iLoaded + " travel(s)",
          );
      },

      onSelectTravel(oEvent) {
        const oTravelContext = oEvent.getSource().getBindingContext();

        // Give the detail Panel the SAME entity context as the row.
        // Its relative bindings now resolve to this Travel.
        this.byId("travelDetailsPanel").setBindingContext(oTravelContext);
        const oViewModel = this.getView().getModel("view");
        oViewModel.setProperty("/hasSelection", true);
        oViewModel.setProperty("/showHint", false);
        console.log(oTravelContext.getObject());
      },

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

        // The previously selected row may disappear after filtering.
        this.byId("travelDetailsPanel").setBindingContext(null);
        const oViewModel = this.getView().getModel("view");
        oViewModel.setProperty("/hasSelection", false);
        oViewModel.setProperty("/showHint", true);

        const oListBinding = this.byId("travelsTable").getBinding("items");

        // Changing OData V4 binding parameters triggers a fresh read.
        // undefined REMOVES the $filter when all filters are cleared.
        console.log({
          $filter: aFilters.length ? aFilters.join(" and ") : undefined,
          $orderby: sOrderBy,
        });
        oListBinding.changeParameters({
          $filter: aFilters.length ? aFilters.join(" and ") : undefined,
          $orderby: sOrderBy,
        });
      },
    });
  },
);
