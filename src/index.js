import { registerBlockType } from '@wordpress/blocks';
import {
	InspectorControls,
	InnerBlocks,
	useBlockProps,
} from '@wordpress/block-editor';
import {
	PanelBody,
	RadioControl,
	TextareaControl,
	BaseControl,
	__experimentalSpacer as Spacer,
	DateTimePicker,
	Notice,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import metadata from '../block.json';

import './style.css';
import './editor.css';

const { name } = metadata;

const buildExpiryDate = ( expiryDate, expiryTime ) => {
	if ( ! expiryDate ) return null;

	let full = expiryDate;

	if ( expiryTime ) {
		full += 'T' + expiryTime;
	} else {
		full += 'T23:59:59';
	}

	const d = new Date( full );
	if ( isNaN( d.getTime() ) ) return null;
	return d;
};

const Edit = ( props ) => {
	const {
		attributes: { expiryDate, expiryTime, action, replacementText },
		setAttributes,
	} = props;

	const timezoneLabel = (() => {
		if (
			typeof window !== 'undefined' &&
			window.ecbExpireContent &&
			window.ecbExpireContent.timezone
		) {
			return window.ecbExpireContent.timezone;
		}

		const settingsGetter =
			typeof window !== 'undefined' &&
			window.wp &&
			window.wp.date &&
			typeof window.wp.date.__experimentalGetSettings === 'function'
				? window.wp.date.__experimentalGetSettings
				: null;

		if ( ! settingsGetter ) {
			return '';
		}

		const tz = settingsGetter().timezone;

		if ( typeof tz === 'string' ) {
			return tz;
		}

		if ( tz && typeof tz === 'object' ) {
			return (
				tz.abbr ||
				tz.formatted ||
				tz.timezone ||
				tz.string ||
				tz.offsetFormatted ||
				''
			);
		}

		return '';
	})();

	const blockProps = useBlockProps( {
		className: 'ecb-expire-content',
	} );

	const expiry = buildExpiryDate( expiryDate, expiryTime );
	const now = new Date();
	const hasExpiry = !! expiry;
	const isExpired = hasExpiry && expiry.getTime() <= now.getTime();

	const onChangeDateTime = ( value ) => {
		if ( ! value ) {
			setAttributes( { expiryDate: '', expiryTime: '' } );
			return;
		}

		let iso = value;
		if ( value instanceof Date ) {
			iso = value.toISOString();
		}

		const parts = String( iso ).split( 'T' );
		if ( parts.length !== 2 ) {
			return;
		}

		const datePart = parts[ 0 ];
		let timePart = parts[ 1 ];

		timePart = timePart.slice( 0, 5 );

		setAttributes( {
			expiryDate: datePart,
			expiryTime: timePart,
		} );
	};

	const currentDateForPicker =
		expiryDate && expiryTime
			? `${ expiryDate }T${ expiryTime }:00`
			: expiryDate
			? `${ expiryDate }T23:59:00`
			: null;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Expiration Settings', 'expire-content-block' ) }
					initialOpen={ true }
				>
					<BaseControl
						label={ __(
							'Expire date & time',
							'expire-content-block'
						) }
						help={ __(
							'After this date/time, the inner content will be hidden or replaced. Times use the site timezone (Settings > General).',
							'expire-content-block'
						) }
						__nextHasNoMarginBottom={ true }
					>
						<div className="ecb-datetime-wrapper">
							<DateTimePicker
								currentDate={ currentDateForPicker }
								onChange={ onChangeDateTime }
								is12Hour={ false }
							/>
							{ timezoneLabel ? (
								<div className="ecb-timezone-note">
									{ __(
										'Site timezone:',
										'expire-content-block'
									) }{ ' ' }
									{ timezoneLabel }
								</div>
							) : null }
						</div>
					</BaseControl>

					<Spacer margin="16px" />

					<RadioControl
						label={ __(
							'Action after expiry',
							'expire-content-block'
						) }
						selected={ action }
						options={ [
							{
								label: __(
									'Hide content',
									'expire-content-block'
								),
								value: 'hide',
							},
							{
								label: __(
									'Replace with message',
									'expire-content-block'
								),
								value: 'replace',
							},
						] }
						onChange={ ( value ) =>
							setAttributes( { action: value } )
						}
					/>

					{ action === 'replace' && (
						<TextareaControl
							label={ __(
								'Replacement message',
								'expire-content-block'
							) }
							help={ __(
								'Shown after the content has expired.',
								'expire-content-block'
							) }
							value={ replacementText }
							onChange={ ( value ) =>
								setAttributes( { replacementText: value } )
							}
							rows={ 3 }
							__nextHasNoMarginBottom={ true }
						/>
					) }

					{ ! hasExpiry && (
						<Notice
							status="warning"
							isDismissible={ false }
							className="ecb-notice"
						>
							{ __(
								'No expiry date set. The content will not automatically hide.',
								'expire-content-block'
							) }
						</Notice>
					) }
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="ecb-expire-header">
					<span className="ecb-label">
						{ __(
							'Expire Content',
							'expire-content-block'
						) }
					</span>
					{ hasExpiry && (
						<span
							className={
								'ecb-expire-badge ' +
								( isExpired
									? 'ecb-expire-badge--expired'
									: 'ecb-expire-badge--active' )
							}
						>
							{ isExpired
								? __(
										'Expired in editor view',
										'expire-content-block'
								  )
								: __(
										'Active until: ',
										'expire-content-block'
								  ) +
								  `${ expiryDate } ${ expiryTime || '' }` }
						</span>
					) }
				</div>

				{ isExpired ? (
					<div className="ecb-expire-preview-overlay">
						<p className="ecb-expire-preview-title">
							{ __(
								'Preview: content has expired',
								'expire-content-block'
							) }
						</p>
						{ action === 'replace' && replacementText ? (
							<p className="ecb-expire-preview-text">
								{ replacementText }
							</p>
						) : (
							<p className="ecb-expire-preview-text">
								{ __(
									'In the frontend, this content will be hidden.',
									'expire-content-block'
								) }
							</p>
						) }
					</div>
				) : (
					<div className="ecb-inner-wrapper">
						<InnerBlocks
							templateLock={ false }
							renderAppender={ InnerBlocks.ButtonBlockAppender }
						/>
					</div>
				) }
			</div>
		</>
	);
};

const Save = () => {
	const blockProps = useBlockProps.save( {
		className: 'ecb-expire-content',
	} );

	return (
		<div { ...blockProps }>
			<div className="ecb-inner-wrapper">
				<InnerBlocks.Content />
			</div>
		</div>
	);
};

registerBlockType( name, {
	...metadata,
	edit: Edit,
	save: Save,
} );
