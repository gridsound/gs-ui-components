"use strict";

class gsuiSVGPatterns {
	static #SVGs = Object.freeze( {
		$keys: gsuiSVGPatterns.#initSVG( "SVG_Keys_" ),
		$drums: gsuiSVGPatterns.#initSVG( "SVG_Drums_" ),
		$slices: gsuiSVGPatterns.#initSVG( "SVG_Slices_" ),
		$automation: gsuiSVGPatterns.#initSVG( "SVG_Automation_" ),
		$buffer: gsuiSVGPatterns.#initSVG( "SVG_Buffer_" ),
		$bufferHD: gsuiSVGPatterns.#initSVG( "SVG_BufferHD_" ),
	} );

	static #initSVG( pref ) {
		const defs = $.$elem( "defs" );
		const svg = $.$elem( "svg", { class: "gsuiSVGPatterns", style: "display:none" }, defs );

		$body.$prepend( svg );
		return Object.freeze( {
			$defs: defs,
			$prefix: pref,
			$map: new Map(),
		} );
	}

	// .........................................................................
	static $clear() {
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$keys.$map );
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$drums.$map );
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$slices.$map );
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$automation.$map );
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$buffer.$map );
		gsuiSVGPatterns.#clearDefs( gsuiSVGPatterns.#SVGs.$bufferHD.$map );
	}
	static #clearDefs( map ) {
		map.forEach( def => def.g.$remove() );
		map.clear();
	}

	// .........................................................................
	static $setSVGViewbox( type, svg, offset, dur, bps ) {
		switch ( type ) {
			case "buffer": return gsuiSVGPatterns.#setSVGViewbox( type, svg, offset * ( 48 / bps ), dur * ( 48 / bps ) );
			case "bufferHD": return gsuiSVGPatterns.#setSVGViewbox( type, svg, offset * 260, dur * 260 );
			default: return gsuiSVGPatterns.#setSVGViewbox( type, svg, offset, dur );
		}
	}
	static #setSVGViewbox( type, svg, x, w ) {
		svg.$viewbox( x, 0, w, gsuiSVGPatterns.#getList( type ).$map.get( svg.$dataId() ).h );
	}
	static $createSVG( type, id ) {
		const SVG = gsuiSVGPatterns.#getList( type );
		const def = SVG.$map.get( id ) || {};
		const use = $.$elem( "use" );

		$.$setAtXL( use, "href", `#${ SVG.$prefix }${ id }` );
		return $( "<svg>" )
			.$dataId( id )
			.$setAttr( "preserveAspectRatio", "none" )
			.$viewbox( def.w || 260, def.h || 48 )
			.$append( use );
	}
	static $add( type, id ) {
		const SVG = gsuiSVGPatterns.#getList( type );

		if ( SVG.$map.has( id ) ) {
			console.error( `gsuiSVGPatterns: ID "${ id }" already used` );
		} else {
			SVG.$map.set( id, {
				w: 0,
				h: 0,
				g: $( "<g>" )
					.$setAttr( { id: `${ SVG.$prefix }${ id }` } )
					.$appendTo( SVG.$defs ),
			} );
		}
	}
	static $delete( type, id ) {
		const map = gsuiSVGPatterns.#getList( type ).$map;

		map.get( id ).g.$remove();
		map.delete( id );
	}
	static $update( type, id, data, dur, svg ) {
		if ( type === "buffer" ) {
			gsuiSVGPatterns.#update( "buffer", id, data );
			gsuiSVGPatterns.#update( "bufferHD", id, data );
		} else {
			gsuiSVGPatterns.#update( type, id, data, dur );
			gsuiSVGPatterns.$setSVGViewbox( type, svg, 0, dur );
		}
	}
	static #update( type, id, data, dur ) {
		const def = gsuiSVGPatterns.#getList( type ).$map.get( id );

		switch ( type ) {
			case "keys": gsuiSVGPatterns.#update2( def, id, dur, 1, ...gsuiSVGPatternsKeys.$render( data ) ); break;
			case "drums": gsuiSVGPatterns.#update2( def, id, dur, 1, ...gsuiSVGPatternsDrums.$render( ...data ) ); break;
			case "slices": gsuiSVGPatterns.#update2( def, id, dur, 1, ...gsuiSVGPatternsSlices.$render( data, dur ) ); break;
			case "automation": gsuiSVGPatterns.#update2( def, id, dur * 10, 1, ...gsuiSVGPatternsAutomation.$render( data, dur ) ); break;
			case "buffer":
			case "bufferHD":
				if ( data ) {
					const grp = $( $.$elem( "g", null,
						$.$elem( "path" ),
						$.$elem( "path" ),
					) );
					const w = type === "buffer" ? data.duration * 48 | 0 : 260;
					const pathData = gsuiWaveform.$getPathChans( data, w, 48 );

					grp.$children().$setAttr( "d", ( _, i ) => `M${ pathData[ i ].replaceAll( ",", "L" ) }` );
					gsuiSVGPatterns.#update2( def, id, w, 48, grp );
				} else {
					gsuiSVGPatterns.#update2( def, id, 260, 48 );
				}
				break;
		}
	}
	static #update2( def, id, w, h, ...elems ) {
		def.w = w;
		def.h = h;
		def.g.$empty().$append( ...elems );
	}

	// .........................................................................
	static #getList( type ) {
		switch ( type ) {
			case "keys": return gsuiSVGPatterns.#SVGs.$keys;
			case "drums": return gsuiSVGPatterns.#SVGs.$drums;
			case "slices": return gsuiSVGPatterns.#SVGs.$slices;
			case "automation": return gsuiSVGPatterns.#SVGs.$automation;
			case "buffer": return gsuiSVGPatterns.#SVGs.$buffer;
			case "bufferHD": return gsuiSVGPatterns.#SVGs.$bufferHD;
		}
	}
}
