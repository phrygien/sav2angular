import { t as BidiModule } from "./bidi-N5W7DUid.js";
import { Ll as ɵɵdefineInjector, Wi as setClassMetadata, io as ɵɵdefineNgModule, qn as NgModule } from "./core-crW4wJtc.js";
import { r as MatRipple } from "./_structural-styles-chunk-BsUX5dZ1.js";
import { i as init_defineProperty, r as _defineProperty } from "./objectSpread2-CmlKsfJG.js";
// node_modules/@angular/material/fesm2022/_ripple-module-chunk.mjs
init_defineProperty();
var _MatRippleModule;
var MatRippleModule = class {};
_MatRippleModule = MatRippleModule;
_defineProperty(MatRippleModule, "ɵfac", function MatRippleModule_Factory(__ngFactoryType__) {
	return new (__ngFactoryType__ || _MatRippleModule)();
});
_defineProperty(MatRippleModule, "ɵmod", /*@__PURE__*/ ɵɵdefineNgModule({
	type: _MatRippleModule,
	imports: [MatRipple],
	exports: [MatRipple, BidiModule]
}));
_defineProperty(MatRippleModule, "ɵinj", /*@__PURE__*/ ɵɵdefineInjector({ imports: [BidiModule] }));
(() => {
	(typeof ngDevMode === "undefined" || ngDevMode) && setClassMetadata(MatRippleModule, [{
		type: NgModule,
		args: [{
			imports: [MatRipple],
			exports: [MatRipple, BidiModule]
		}]
	}], null, null);
})();
export { MatRippleModule as t };
