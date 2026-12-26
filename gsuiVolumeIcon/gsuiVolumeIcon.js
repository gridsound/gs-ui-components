"use strict";

class gsuiVolumeIcon extends gsui0ne {
	constructor() {
		super( {
			$tagName: "gsui-volume-icon",
			$template: $.$elem( "gsui-icon" ),
			$attributes: {
				value: 1,
			},
		} );
	}

	// .........................................................................
	static get observedAttributes() {
		return [ "value", "mute", "error" ];
	}
	$attributeChanged() {
		this.$element.$setAttr( "icon", this.#getIco() );
	}

	// .........................................................................
	#getIco() {
		const v = +this.$getAttr( "value" );

		if ( this.$hasAttr( "error" ) ) { return "volume-error"; }
		if ( this.$hasAttr( "mute" ) ) { return "volume-mute"; }
		if ( v <= 0 ) { return "volume-zero"; }
		if ( v >= 1 ) { return "volume-high"; }
		if ( v < .5 ) { return "volume-low"; }
		return "volume";
	}
}

$.$define( "gsui-volume-icon", gsuiVolumeIcon );
