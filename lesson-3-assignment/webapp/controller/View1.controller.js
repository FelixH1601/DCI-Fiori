sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageToast"],
  (Controller, MessageToast) => {
    "use strict";

    return Controller.extend("lesson3assignment.controller.View1", {
      onInit() {},

      onCheckEmployee() {
        const oNameInput = this.byId("employeeNameInput");
        const oJobTitleInput = this.byId("jobTitleInput");
        const sName = oNameInput.getValue().trim();
        const sJobTitle = oJobTitleInput.getValue().trim();
        const sDepartment = this.byId("departmentSelect").getSelectedKey();
        const oStatus = this.byId("checkStatus");
        const errorMessages = [];
        let bNameValid = true;
        let bJobTitleValid = true;
        if (!sName) {
          oNameInput.setValueState("Error");
          oNameInput.setValueStateText("Enter an employee name.");
          errorMessages.push("Name required");
          oStatus.setState("Error");
          oNameInput.focus();
          bNameValid = false;
        } else {
          oNameInput.setValueState("None");
        }
        if (!sJobTitle) {
          oJobTitleInput.setValueState("Error");
          oJobTitleInput.setValueStateText("Enter a job title.");
          errorMessages.push("Job title required");
          oStatus.setState("Error");
          oJobTitleInput.focus();
          bJobTitleValid = false;
        } else {
          oJobTitleInput.setValueState("None");
        }
        if (errorMessages.length > 0) {
          console.log(errorMessages);
          oStatus.setText("Details invalid: " + errorMessages.join(", "));
          bNameValid ? oJobTitleInput.focus() : oNameInput.focus();
        } else {
          oNameInput.setValueState("None");
          oJobTitleInput.setValueState("None");
          oStatus.setText("Details valid");
          oStatus.setState("Success");
          MessageToast.show(
            "Employee details are valid: " +
              sName +
              " / " +
              sJobTitle +
              " / " +
              sDepartment,
          );
        }
      },

      onClear() {
        this.byId("employeeNameInput").setValue("").setValueState("None");
        this.byId("departmentSelect").setSelectedKey("IT");
        this.byId("checkStatus").setText("Not checked").setState("Information");
        this.byId("jobTitleInput").setValue("").setValueState("None");
        this.byId("employeeNameInput").focus();
      },
    });
  },
);
