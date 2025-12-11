<?php

if ( ! function_exists( 'ecb_render_expire_content_block' ) ) {
	function ecb_render_expire_content_block( $attributes, $content, $block ) {
		$expiry_date      = isset( $attributes['expiryDate'] ) ? $attributes['expiryDate'] : '';
		$expiry_time      = isset( $attributes['expiryTime'] ) ? $attributes['expiryTime'] : '';
		$action           = isset( $attributes['action'] ) ? $attributes['action'] : 'hide';
		$replacement_text = isset( $attributes['replacementText'] ) ? $attributes['replacementText'] : '';

		$allowed_actions = array( 'hide', 'replace' );
		if ( ! in_array( $action, $allowed_actions, true ) ) {
			$action = 'hide';
		}

		wp_enqueue_style( 'ecb-expire-content-style' );

		if ( empty( $expiry_date ) ) {
			return $content;
		}

		if ( empty( $expiry_time ) ) {
			$expiry_time = '23:59:59';
		} elseif ( strlen( $expiry_time ) === 5 ) {
			$expiry_time .= ':00';
		}

		$timezone     = wp_timezone();
		$datetime_str = sprintf( '%s %s', $expiry_date, $expiry_time );
		$dt           = date_create_from_format( 'Y-m-d H:i:s', $datetime_str, $timezone );

		if ( ! $dt ) {
			if ( current_user_can( 'edit_posts' ) ) {
				return '<!-- ECB: invalid expiry date/time -->' . $content;
			}
			return $content;
		}

		$expiry_ts  = $dt->getTimestamp();
		$current_ts = ( new DateTimeImmutable( 'now', $timezone ) )->getTimestamp();

		$show_debug = apply_filters(
			'ecb_show_debug',
			is_user_logged_in() && current_user_can( 'edit_posts' )
		);

		$debug_comment = $show_debug
			? sprintf(
				'<!-- ECB debug: tz=%s, now=%s (%d), expiry=%s (%d), action=%s -->',
				wp_timezone_string(),
				wp_date( 'Y-m-d H:i:s', $current_ts, $timezone ),
				$current_ts,
				$datetime_str,
				$expiry_ts,
				$action
			)
			: '';

		if ( $current_ts < $expiry_ts ) {
			return $debug_comment . $content;
		}

		if ( 'replace' === $action && ! empty( $replacement_text ) ) {
			return $debug_comment . sprintf(
				'<div class="ecb-replacement">%s</div>',
				wp_kses_post( $replacement_text )
			);
		}

		return $debug_comment;
	}
}
