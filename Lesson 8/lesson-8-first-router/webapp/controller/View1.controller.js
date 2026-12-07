sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
  "use strict";

  return Controller.extend("lesson8firstrouter.controller.View1", {
    onInit() {},

    onSettings() {
      const router = this.getOwnerComponent().getRouter();
      router.navTo("RouteSettings");
    },
  });
});
