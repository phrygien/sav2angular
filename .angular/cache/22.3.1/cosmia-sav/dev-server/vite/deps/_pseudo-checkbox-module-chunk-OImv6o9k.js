import { t as BidiModule } from "./bidi-C1w4307Q.js";
import { Pl as ɵɵdefineInjector, Wi as setClassMetadata, io as ɵɵdefineNgModule, qn as NgModule } from "./core-UgBJyrGx.js";
import { t as MatPseudoCheckbox } from "./_pseudo-checkbox-chunk-CwVn2stO.js";
import { n as _defineProperty } from "./objectSpread2-7HcptuV8.js";
// node_modules/@angular/material/fesm2022/_pseudo-checkbox-module-chunk.mjs
var _MatPseudoCheckboxModule;
var MatPseudoCheckboxModule = class {};
_MatPseudoCheckboxModule = MatPseudoCheckboxModule;
_defineProperty(MatPseudoCheckboxModule, "ɵfac", function MatPseudoCheckboxModule_Factory(__ngFactoryType__) {
	return new (__ngFactoryType__ || _MatPseudoCheckboxModule)();
});
_defineProperty(MatPseudoCheckboxModule, "ɵmod", /*@__PURE__*/ ɵɵdefineNgModule({
	type: _MatPseudoCheckboxModule,
	imports: [MatPseudoCheckbox],
	exports: [MatPseudoCheckbox, BidiModule]
}));
_defineProperty(MatPseudoCheckboxModule, "ɵinj", /*@__PURE__*/ ɵɵdefineInjector({ imports: [BidiModule] }));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(MatPseudoCheckboxModule, [{
		type: NgModule,
		args: [{
			imports: [MatPseudoCheckbox],
			exports: [MatPseudoCheckbox, BidiModule]
		}]
	}], null, null);
})();
export { MatPseudoCheckboxModule as t };
