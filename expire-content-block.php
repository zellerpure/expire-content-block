<?php
/**
 * Plugin Name: Expire Content Block
 * Description: Automatically hide or replace inner content after a specific date/time.
 * Version: 1.0.0
 * Author: zellerpure
 * Text Domain: expire-content-block
 * License: GPL-2.0-or-later
 * License URI: https://www.gnu.org/licenses/gpl-2.0.html
 */

defined( 'ABSPATH' ) || exit;

function ecb_register_block() {
	$dir = __DIR__;

	$asset_path = $dir . '/build/index.asset.php';

	if ( ! file_exists( $asset_path ) ) {
		if ( is_admin() ) {
			wp_die( esc_html__( 'Expire Content Block assets are missing. Please run "npm run build".', 'expire-content-block' ) );
		}
		return;
	}

	$asset_file = include $asset_path;

	wp_register_script(
		'ecb-expire-content-editor-script',
		plugins_url( 'build/index.js', __FILE__ ),
		$asset_file['dependencies'],
		$asset_file['version'],
		true
	);
	$tz_string = wp_timezone_string();
	if ( ! $tz_string ) {
		$offset    = get_option( 'gmt_offset', 0 );
		$tz_string = 'UTC' . ( $offset >= 0 ? '+' : '' ) . $offset;
	}
	wp_add_inline_script(
		'ecb-expire-content-editor-script',
		sprintf(
			'window.ecbExpireContent = window.ecbExpireContent || {}; window.ecbExpireContent.timezone = %s;',
			wp_json_encode( $tz_string )
		),
		'before'
	);

	wp_register_style(
		'ecb-expire-content-style',
		plugins_url( 'build/style-index.css', __FILE__ ),
		array(),
		$asset_file['version']
	);

	wp_register_style(
		'ecb-expire-content-editor-style',
		plugins_url( 'build/index.css', __FILE__ ),
		array( 'wp-edit-blocks' ),
		$asset_file['version']
	);

	register_block_type(
		$dir . '/block.json',
		array(
			'render_callback' => 'ecb_render_expire_content_block',
		)
	);
}
add_action( 'init', 'ecb_register_block' );

require_once __DIR__ . '/render.php';
