"use strict";

class gsuiSample extends gsui0ne {
	#bufEdit = $noop;
	#bufPlayer = null;
	#intervalId = null;
	#currentTiming = false;
	#promises = new Map( [
		[ "rename", ( _id, name ) => Promise.resolve( name ) ],
		[ "editbpm", ( _id, bpm ) => Promise.resolve( bpm ) ],
		[ "delete", () => Promise.resolve() ],
	] );

	// .........................................................................
	constructor() {
		const popId = GSUuuid();

		super( {
			$tagName: "gsui-sample",
			$template: $.$elem( "gsui-sample-in", null,
				$.$elem( "gsui-sample-head", null,
					$.$button( { "data-prop": "grip" },
						$.$icon( { icon: "grip-v" } ),
					),
					$.$elem( "gsui-buttons", null,
						$.$elem( "gsui-button", { "data-prop": "play", icon: "play", model: "submit" } ),
						$.$elem( "gsui-button", { "data-prop": "stop", icon: "stop", model: "submit", disabled: true } ),
					),
					$.$elem( "gsui-button", { "data-prop": "loop", icon: "loop", light: true } ),
					$.$elem( "gsui-sample-name", { class: "gsui-ellipsis" } ),
					$.$elem( "gsui-sample-bpm" ),
					$.$elem( "gsui-sample-format" ),
					$.$elem( "gsui-sample-info", null,
						$.$elem( "gsui-sample-duration" ),
						$.$elem( "gsui-sample-size" ),
					),
					$.$elem( "gsui-button", { "data-prop": "options", popovertarget: popId, icon: "ellipsis-v" } ),
				),
				$.$elem( "gsui-dropdown", { id: popId, clicknclose: true },
					$.$elem( "gsui-dropdown-option", { value: "rename",     icon: "pen",         name: GSTX.$rename               } ),
					$.$elem( "gsui-dropdown-option", { value: "editbpm",    icon: "pen",         name: GSTX.$editBPM              } ),
					$.$elem( "gsui-dropdown-option", { value: "edit",       icon: "square-dash", name: GSTX.$editTrim             } ),
					$.$elem( "gsui-dropdown-option", { value: "download",   icon: "download",    name: GSTX.$download             } ),
					$.$elem( "gsui-dropdown-option", { value: "convertmp3", icon: "file-mp3",    name: GSTX.$convertToMP3         } ),
					$.$elem( "gsui-dropdown-option", { value: "clonemp3",   icon: "file-mp3",    name: GSTX.$cloneToMP3           } ),
					$.$elem( "gsui-dropdown-option", { value: "delete",     icon: "trash",       name: GSTX.$delete, danger: true } ),
				),
				$.$elem( "gsui-sample-body", null,
					$.$elem( "gsui-sample-player", null,
						$.$elem( "gsui-waveform", { res: "512 256" } ),
						$.$elem( "gsui-sample-slider", null,
							$.$elem( "gsui-sample-cursor" ),
						),
					),
				),
			),
			$attributes: {
				tabindex: -1,
			},
			$elements: {
				$name: "gsui-sample-name",
				$infoDur: "gsui-sample-duration",
				$infoBPM: "gsui-sample-bpm",
				$infoSize: "gsui-sample-size",
				$infoFormat: "gsui-sample-format",
				$slider: "gsui-sample-slider",
				$cursor: "gsui-sample-cursor",
				$head: "gsui-sample-head",
				$playBtn: "[data-prop='play']",
				$stopBtn: "[data-prop='stop']",
				$menuBtn: "[data-prop='options']",
				$mp3Btns: "gsui-dropdown-option[value$='mp3']",
				$body: "gsui-sample-body",
				$waveform: "gsui-waveform",
				$editOpt: "gsui-dropdown-option[value='edit']",
			},
		} );
		this.$elements.$head.$on( {
			click: this.#onclick.bind( this ),
			dblclick: this.#dblclick.bind( this ),
		} );
		this.$elements.$slider.$on( {
			dragstart: e => e.preventDefault(),
			pointerdown: this.#sliderPtrDown.bind( this ),
			pointermove: this.#sliderPtrMove.bind( this ),
			pointerup: this.#sliderPtrUp.bind( this ),
			pointercancel: this.#sliderPtrUp.bind( this ),
		} );
		this.$listen( {
			[ GSEV_BUFFEREDITOR_EXIT ]: () => {
				this.$rmAttr( "editing" );
			},
			[ GSEV_DROPDOWN_CLICK ]: d => {
				switch ( d.$args[ 0 ] ) {
					case "edit": this.#clickEdit(); break;
					case "rename": this.#clickRename(); break;
					case "delete": this.#clickDelete(); break;
					case "editbpm": this.#clickEditBPM(); break;
					case "download": this.#clickDownload(); break;
					case "clonemp3": this.#clickCloneMP3(); break;
					case "convertmp3": this.#clickConvertMP3(); break;
				}
				this.$focus();
			},
		} );
		this.#setSlider( 0 );
	}

	// .........................................................................
	static get observedAttributes() {
		return [ "hash", "order", "name", "format", "size", "bpm", "duration", "editing", "looping" ];
		// + "playing", "paused"
	}
	$attributeChanged( prop, val ) {
		switch ( prop ) {
			case "looping": this.#bufPlayer?.$bfplLoop( val === "" ); break;
			case "editing": this.#setEditing( val === "" ); break;
			case "order": this.$css( "order", val ); break;
			case "name": this.$elements.$name.$text( val ); break;
			case "size": this.$elements.$infoSize.$text( GSUmathFloatHuman( +val ) ); break;
			case "bpm": this.$elements.$infoBPM.$text( +val || "" ); break;
			case "duration": this.$elements.$infoDur.$text( `${ val } ${ GSTX.$unitSecondSec }` ); break;
			case "format":
				this.$elements.$infoFormat.$text( val );
				this.$elements.$mp3Btns.$css( "display", val === "wav" ? "flex" : "none" );
			case "hash": this.#bufPlayer && this.#initAudio(); break;
		}
	}
	$onmessage( type, a, b ) {
		switch ( type ) {
			case GSEV_SAMPLE_DRAW: this.$elements.$waveform.$message( GSEV_WAVEFORM_DRAW, a ); break;
			case GSEV_SAMPLE_STOP: this.#audioStop(); break;
			case GSEV_SAMPLE_PLAYTOGGLE: this.#clickPlay(); break;
			case GSEV_API_PROMISE: this.#promises.set( a, b ); break;
		}
	}
	$disconnected() {
		this.#audioStop();
	}

	// .........................................................................
	#setEditing( b ) {
		this.$elements.$editOpt.$disabled( b );
		this.$elements.$playBtn.$disabled( b );
		if ( !b ) {
			this.#bufEdit.$remove();
			this.#bufEdit = $noop;
			this.$rmAttr( "playing", "paused" );
		} else {
			this.#bufEdit = $( "<gsui-buffer-editor>" ).$appendTo( this.$elements.$body );
			this.#audioStop();
			this.#getAudioBuffer()
				.then( buf => GSUwait( .2 ).then( () => buf ) )
				.then( buf => this.#bufEdit.$message( GSEV_BUFFEREDITOR_BUFFER, buf ) )
				.finally( () => this.$elements.$menuBtn.$loading( false ) );
		}
	}
	#sliderPtrDown( e ) {
		if ( this.$hasAttr( "playing" ) || this.$hasAttr( "paused" ) ) {
			this.$elements.$slider.$setPtrCapture( e.pointerId );
			this.#currentTiming = true;
			this.#sliderPtrMove( e );
		}
	}
	#sliderPtrMove( e ) {
		if ( this.#currentTiming ) {
			this.#setSlider( this.#getSliderVal( e.pageX ) );
		}
	}
	#sliderPtrUp( e ) {
		this.$elements.$slider.$relPtrCapture( e.pointerId );
		this.#currentTiming = false;
		if ( this.#bufPlayer ) {
			this.#bufPlayer.$bfplTime( this.#getSliderVal( e.pageX ) );
		}
	}
	#getSliderVal( px ) {
		const bcr = this.$elements.$slider.$bcr();

		return ( px - bcr.x ) / bcr.w;
	}
	#setSlider( n ) {
		const p = GSUmathClamp( n, 0, 1 ) * 100;

		this.$elements.$cursor
			.$css( "translate", `${ -100 + p }% 0` )
			.$css( "opacity", p === 0 || p === 100 ? 0 : 1 );
	}

	// .........................................................................
	#calcURL() {
		const [ hash, format ] = this.$getAttr( "hash", "format" );

		return `${ GSURL.$gsSmps }/${ hash }.${ format }`;
	}
	#getAudioBuffer() {
		return fetch( this.#calcURL() ).then( res => gswaContext.$decodeAudioData( res ) );
	}
	#initAudio() {
		this.$elements.$playBtn.$loading( true );
		return gswaContext.$resume()
			.then( () => this.#getAudioBuffer() )
			.then( buf => {
				gswaBuffers.$sabSetBuffer( this.$dataId(), buf );
				if ( !this.#bufPlayer ) {
					this.#bufPlayer = new gswaBufferPlayer();
					this.#bufPlayer.$onended = this.#audioStop.bind( this );
					this.#bufPlayer.$bfplLoop( this.$hasAttr( "looping" ) );
					this.#bufPlayer.$bfplConnect( gswaContext.$getDest() );
				}
				this.#bufPlayer.$bfplSource( ...gswaBuffers.$sabGetBuffer( this.$dataId() ) );
			} )
			.finally( () => this.$elements.$playBtn.$loading( false ) );
	}
	#audioPlay( b ) {
		$( "gsui-sample:is([playing],[paused])" )
			.$filter( el => el !== this )
			.$message( GSEV_SAMPLE_STOP );
		if ( b && !this.#bufEdit.$size() ) {
			this.#intervalId = GSUsetInterval( () => {
				if ( !this.#currentTiming ) {
					this.#setSlider( this.#bufPlayer.$bfplTime() );
				}
			}, 1 / 60 );
			this.$elements.$stopBtn.$disabled( false );
		} else {
			GSUclearInterval( this.#intervalId );
			this.#intervalId = null;
		}
		this.#bufEdit.$message( GSEV_BUFFEREDITOR_PLAYTOGGLE );
		if ( this.#bufPlayer && ( !b || !this.#bufEdit.$size() ) ) {
			GSUaudioParamSet( this.#bufPlayer.$play, +b );
			this.$elements.$playBtn.$setAttr( "icon", b ? "pause" : "play" );
		}
		this.$setAttr( "playing", b ).$setAttr( "paused", !b );
	}
	#audioStop() {
		GSUclearInterval( this.#intervalId );
		this.#bufPlayer?.$bfplKill();
		this.#bufPlayer =
		this.#intervalId = null;
		this.#setSlider( 0 );
		this.$rmAttr( "playing", "paused" );
		this.$elements.$playBtn.$setAttr( "icon", "play" );
		this.$elements.$stopBtn.$disabled( true );
		this.#bufEdit.$message( GSEV_BUFFEREDITOR_STOP );
	}
	#audioLoop() {
		this.$togAttr( "looping" );
	}

	// .........................................................................
	#onclick( e ) {
		switch ( $.$dataProp( e.target ) ) {
			case "play": this.#clickPlay(); break;
			case "stop": this.#audioStop(); break;
			case "loop": this.#audioLoop(); break;
		}
		this.$focus();
	}
	#dblclick( e ) {
		switch ( $.$tag( e.target ) ) {
			case "gsui-sample-name": this.#clickRename(); break;
			case "gsui-sample-bpm": this.#clickEditBPM(); break;
		}
	}
	#clickPlay() {
		!this.#bufPlayer && !this.#bufEdit.$size()
			? this.#initAudio().then( () => this.#audioPlay( true ) )
			: this.#audioPlay( this.#bufEdit.$size()
				? !this.#bufEdit.$hasAttr( "playing" )
				: !this.#intervalId
			);
	}
	#clickRename() {
		this.$elements.$menuBtn.$loading( true );
		return $popup.$prompt( GSTX.$samplesMvSample, "", this.$getAttr( "name" ) )
			.then( name => {
				if ( !name || name === this.$getAttr( "name" ) ) {
					throw "";
				}
				return name;
			} )
			.then( name => this.#promises.get( "rename" )( this.$dataId(), name ) )
			.then( name => this.$setAttr( "name", name ) )
			.finally( () => this.$elements.$menuBtn.$loading( false ) );
	}
	#clickDownload() {
		const [ name, format ] = this.$getAttr( "name", "format" );

		GSUdownloadURL( `${ name }.${ format }`, this.#calcURL() );
	}
	#clickDelete() {
		this.$elements.$menuBtn.$loading( true );
		this.#promises.get( "delete" )( this.$dataId() )
			.then( () => this.$setAttr( "size", 0 ).$dispatch( GSEV_SAMPLE_DELETED ).$remove() )
			.finally( () => this.$elements.$menuBtn.$loading( false ) );
	}
	#clickCloneMP3() {
		this.$dispatch( GSEV_SAMPLE_CLONEMP3, this.$dataId(), this.#calcURL() );
	}
	#clickConvertMP3() {
		this.$dispatch( GSEV_SAMPLE_CONVERTMP3, this.$dataId(), this.#calcURL() );
	}
	#clickEditBPM() {
		this.$elements.$menuBtn.$loading( true );
		return $popup.$prompt( GSTX.$samplesEditBPM, "", this.$getAttr( "bpm" ) )
			.then( bpm => {
				if ( bpm === this.$getAttr( "bpm" ) ) {
					throw "";
				}
				return +bpm || 0;
			} )
			.then( bpm => this.#promises.get( "editbpm" )( this.$dataId(), bpm ) )
			.then( bpm => this.$setAttr( "bpm", bpm ) )
			.finally( () => this.$elements.$menuBtn.$loading( false ) );
	}
	#clickEdit() {
		this.$elements.$menuBtn.$loading( true );
		this.$addAttr( "editing" );
	}
}

$.$define( "gsui-sample", gsuiSample );
