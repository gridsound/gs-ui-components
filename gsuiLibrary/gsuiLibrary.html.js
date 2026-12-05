"use strict";

$.$setTemplate( "gsui-library", () => [
	$.$elem( "gsui-library-body", null,
		$.$elem( "gsui-library-placeholder", null, "..." ),
	),
] );

$.$setTemplate( "gsui-library-sep", id =>
	$.$elem( "gsui-library-sep", { "data-id": id, expanded: true },
		$.$button( { tabindex: -1 },
			$.$icon( { icon: "caret-right" } ),
			$.$span( null, id ),
		),
	)
);

$.$setTemplate( "gsui-library-sample", ( ch0, ch1 ) =>
	$.$elem( "gsui-library-sample", null,
		$.$elem( "svg", { viewBox: "0 0 40 10", preserveAspectRatio: "none" },
			$.$elem( "path", { d: ch0 && `M${ ch0.replaceAll( ",", "L" ) }` } ),
			$.$elem( "path", { d: ch1 && `M${ ch1.replaceAll( ",", "L" ) }` } ),
		),
	)
);
