/**
 * The contract between an ioBroker web component and the application that shows it (vis-2, devices, aura, admin).
 *
 * A web component is an ES module that
 * 1. registers its custom element when it is imported (guarded against a second import, see `defineWebComponent`),
 * 2. exports `manifest` - a JSON-serializable {@link WebComponentManifest}.
 *
 * The host then sets two properties on the element:
 * - `socket`: the connection to ioBroker, see {@link WebComponentSocket}
 * - `settings`: the values of the settings the manifest describes, a new object on every change
 *
 * and, if it has them, optional ones: `theme`, `editMode`, `dialogs`, `value` and `autoHeight`, see {@link WebComponentElement}.
 *
 * To tell the host something, the element dispatches a `CustomEvent` that bubbles, is composed and can be
 * cancelled; a host that calls `preventDefault()` answers it itself.
 */

/** A text in one or several languages, like `common.name` of an object */
export type WebComponentText = ioBroker.StringOrTranslated;

/** What a host has to be able to show of the settings - a subset of JSON-Config */
export type WebComponentSettingType =
    | 'text'
    | 'password'
    | 'number'
    | 'slider'
    | 'checkbox'
    | 'color'
    | 'select'
    | 'selectSendTo'
    | 'autocompleteSendTo'
    | 'objectId'
    | 'instance'
    | 'file'
    | 'header'
    | 'staticText'
    | 'divider';

export interface WebComponentSettingOption {
    value: string | number | boolean;
    label: WebComponentText;
}

/** One entry of `items` in a JSON-Config panel */
export interface WebComponentSetting {
    type: WebComponentSettingType;
    label?: WebComponentText;
    /** Explanation of the field */
    help?: WebComponentText;
    /** The text of `header` and `staticText` */
    text?: WebComponentText;
    default?: string | number | boolean;
    /** `number`, `slider` */
    min?: number;
    max?: number;
    step?: number;
    /** `text`: more than one line */
    minRows?: number;
    /** `select`; `autocompleteSendTo`: shown in addition to the answer of the instance */
    options?: WebComponentSettingOption[];
    /** `selectSendTo`, `autocompleteSendTo`: the command sent to the instance, `send` if missing */
    command?: string;
    /** `selectSendTo`, `autocompleteSendTo`: the message, as a pattern over `data` that gives JSON */
    jsonData?: string;
    /** `selectSendTo`, `autocompleteSendTo`: the message as it is, if there is no `jsonData` */
    data?: unknown;
    /**
     * `selectSendTo`, `autocompleteSendTo`: the instance asked, like `my-adapter.0` or `${data.instance}`; the first
     * instance of the adapter of the component if missing
     */
    instance?: string;
    /** `selectSendTo`, `autocompleteSendTo`: settings whose change asks the instance again */
    alsoDependsOn?: string[];
    /** `autocompleteSendTo`: any text is a value, not only one of the options */
    freeSolo?: boolean;
    /** `autocompleteSendTo`: the longest text */
    maxLength?: number;
    /** `instance`: instances of this adapter only */
    adapter?: string;
    /** `objectId`: objects of these types only, `state` if missing - as in JSON-Config */
    types?: ioBroker.ObjectType | ioBroker.ObjectType[];
    /** `objectId`: this object and the ones below it only, e.g. `flow.0.diagrams` - as in JSON-Config */
    root?: string;
    /** `file`: this storage (meta object) and the path below it only, e.g. `vis-2.0/main/img` - as in JSON-Config */
    limitPath?: string;
    /** `file`: files with these extensions only, e.g. `['png', 'svg', 'jpg']` */
    filterFiles?: string[];
    /** `file`: the value can only be chosen in the dialog, not typed in */
    disableEdit?: boolean;
    /** JS expression over `data` (the values of all settings), as in JSON-Config */
    hidden?: string;
    /** JS expression over `data` (the values of all settings), as in JSON-Config */
    disabled?: string;
}

/** A JSON-Config panel: the keys of `items` are the names of the settings */
export interface WebComponentSettingsPanel {
    type: 'panel';
    label?: WebComponentText;
    items: Record<string, WebComponentSetting>;
}

/** A JSON-Config tab panel: each tab is a group of settings */
export interface WebComponentSettingsTabs {
    type: 'tabs';
    items: Record<string, WebComponentSettingsPanel>;
}

/** The size a component looks best in */
export interface WebComponentSize {
    /** In px */
    width: number;
    /** In px */
    height: number;
    /**
     * Optional, false if missing. True: the component works in exactly this size only - the host shows it so and
     * lets nobody resize it
     */
    noResize?: boolean;
    /**
     * Optional, false if missing. True: the component can show itself in its natural height - a host may offer the
     * user to let it grow with its content and then sets the property `autoHeight` on the element. `height` stays
     * the size for a fixed box
     */
    autoHeight?: boolean;
}

export interface WebComponentManifest {
    /** Optional: the JSON schema of a manifest file, for editors - `@iobroker/web-components/schemas/manifest.json` */
    $schema?: string;
    /** Version of this contract, 1 for now */
    manifestVersion: 1;
    /** Name of the custom element: lower case, must contain a `-` */
    tag: string;
    /** Name of the component, e.g. for a palette */
    name: WebComponentText;
    description?: WebComponentText;
    /** Picture of the component: a `data:` URL or a URL relative to the manifest file */
    icon?: string;
    /**
     * The ES module that defines the element, relative to the manifest file. A host imports it only when it shows
     * the element. Required in a manifest file; a module that exports its manifest leaves it out
     */
    module?: string;
    /** The size the element looks best in. A host uses it for a new instance */
    size?: WebComponentSize;
    /**
     * Optional, false if missing. True: the component edits a value (property `value`, event `iob-change`), so a
     * host that keeps values offers to bind it, and a host without values can leave it out of its palette
     */
    editsValue?: boolean;
    /** The settings of the component, in JSON-Config */
    settings: WebComponentSettingsPanel | WebComponentSettingsTabs;
}

/** Called with the new object, or `null` when it was deleted */
export type WebComponentObjectChangeHandler = (id: string, obj: ioBroker.Object | null | undefined) => void;

/**
 * The part of `Connection` (`@iobroker/socket-client`) a web component may rely on. Every host has such a
 * connection anyway: vis-2, admin, devices and every app built on `@iobroker/gui-components`.
 */
export interface WebComponentSocket {
    systemLang: ioBroker.Languages;
    subscribeState(id: string | string[], cb: ioBroker.StateChangeHandler): Promise<void>;
    unsubscribeState(id: string | string[], cb?: ioBroker.StateChangeHandler): void;
    getState(id: string): Promise<ioBroker.State | null | undefined>;
    setState(id: string, val: ioBroker.StateValue | ioBroker.SettableState, ack?: boolean): Promise<void>;
    getObject(id: string): Promise<ioBroker.Object | null | undefined>;
    subscribeObject(id: string | string[], cb: WebComponentObjectChangeHandler): Promise<void>;
    unsubscribeObject(id: string | string[], cb?: WebComponentObjectChangeHandler): Promise<void>;
    getHistory(id: string, options: ioBroker.GetHistoryOptions): Promise<ioBroker.GetHistoryResult>;
    /**
     * The objects of one type whose IDs lie between `start` and `end`, by ID - read once, not kept up to date
     *
     * For what a component has to find rather than name, e.g. the players of the instance of a setting:
     * `getObjectViewSystem('channel', 'music-assistant.0.players.', 'music-assistant.0.players.香')`.
     * Ask for a range as narrow as possible: without `start` and `end` it is every object of that type.
     *
     * @param type the type of the objects, e.g. `channel`
     * @param start the first ID
     * @param end the last ID; `<start>香` for everything below `start`
     */
    getObjectViewSystem<T extends ioBroker.ObjectType>(
        type: T,
        start?: string,
        end?: string,
    ): Promise<Record<string, ioBroker.AnyObject & { type: T }>>;
    /**
     * Send a command to an adapter instance and get its answer
     *
     * @param instance e.g. `flow.0`
     * @param command the command the adapter understands
     * @param data what the command needs
     */
    sendTo<T = unknown>(instance: string, command: string, data?: unknown): Promise<T>;
}

/** The values of the settings as the element gets them, keyed by the names in `items` */
export type WebComponentSettings = Record<string, string | number | boolean | undefined>;

/** Light or dark */
export type WebComponentThemeType = 'light' | 'dark';

/**
 * The theme of the host: its colors and its font, for what a component cannot take from the inherited CSS - a button
 * in the primary color, a panel on the page, the colors of a chart, text drawn into a canvas. Colors are CSS colors.
 * A host built with MUI gets it with `getWebComponentTheme(muiTheme)`.
 */
export interface WebComponentTheme {
    type: WebComponentThemeType;
    /** The main color of the host: buttons, links, the selected item */
    primary: string;
    /** Text on `primary` */
    primaryContrast: string;
    /** The color for accents beside `primary` */
    secondary: string;
    /** Text on `secondary` */
    secondaryContrast: string;
    /** The page behind the component */
    background: string;
    /** Panels, cards and dialogs on the page */
    paper: string;
    /** Text */
    text: string;
    /** Less important text: units, hints, labels */
    textSecondary: string;
    /** Lines between parts and borders */
    divider: string;
    error: string;
    warning: string;
    info: string;
    success: string;
    /** CSS `font-family` of the host */
    fontFamily: string;
    /** Base font size of the host in px */
    fontSize: number;
    /** Corner radius of buttons and fields in px; panels take about twice of it */
    borderRadius: number;
}

interface WebComponentDialogBase {
    title?: WebComponentText;
    /** In px; the host gives less on a small screen */
    width?: number;
    /** In px; the host gives less on a small screen */
    height?: number;
}

/**
 * A dialog whose content the component renders itself; the host only frames it (title, close button, backdrop)
 *
 * The host moves `element` into its dialog, so the element brings its own styles (a shadow root). It closes the
 * dialog by dispatching `iob-dialog-close` (bubbling, composed) with the result as `detail`.
 */
export interface WebComponentElementDialog extends WebComponentDialogBase {
    element: HTMLElement;
}

/** A dialog the host renders completely: fields like the settings, a JSON-Config panel */
export interface WebComponentFormDialog extends WebComponentDialogBase {
    form: WebComponentSettingsPanel;
    /** The values to start with, keyed by the names in `form.items`; else their `default` */
    data?: WebComponentSettings;
    /** Text of the button that takes the values, `OK` if missing */
    ok?: WebComponentText;
    /** Text of the button that drops them, `Cancel` if missing */
    cancel?: WebComponentText;
}

export type WebComponentDialogRequest = WebComponentElementDialog | WebComponentFormDialog;

/** `detail` of the event `iob-navigate` */
export interface WebComponentNavigateDetail {
    /** Name of the view of the host, as the user wrote it into the settings of the component */
    view: string;
}

/** Dialogs of the host - optional property `dialogs` of the element */
export interface WebComponentDialogs {
    /**
     * Show a dialog and resolve when it closes: with the values for a form (typed as the form declares them, like
     * settings), with the `detail` of `iob-dialog-close` for an element, with `null` when the user cancelled
     *
     * @param request what to show
     */
    open(request: WebComponentDialogRequest): Promise<unknown>;
}

/** The element as the host sees it */
export interface WebComponentElement extends HTMLElement {
    socket?: WebComponentSocket | null;
    settings?: WebComponentSettings;
    /**
     * Optional: the theme of the host, a complete object (`getWebComponentTheme()`); the light theme of ioBroker if
     * the host does not set it. The base class also takes `light` or `dark` of hosts older than the object
     */
    theme?: WebComponentTheme;
    /**
     * Optional: true while the user arranges the page in the editor of the host. The element then writes no
     * states and reacts to no clicks, and may show sample data where settings are still missing
     */
    editMode?: boolean;
    /** Optional: dialogs in the look of the host; without them a component takes the `<dialog>` of the browser */
    dialogs?: WebComponentDialogs | null;
    /**
     * Optional: the value the component edits, for a host that stores one - in JSON-Config the value of the
     * attribute of its item. JSON. The component changes it with the event `iob-change` (`CHANGE_EVENT`) and takes
     * the new value itself when the host took it; the host sets `value` again only when the stored value differs
     * from it - changed by another field, or stored otherwise than sent (a limit, a confirmation the user declined)
     */
    value?: unknown;
    /**
     * Optional: set by the host only for a component whose manifest has `size.autoHeight`, and only when the user
     * chose it. The element then takes its natural height (no `height: 100%`, no scrolling inside) and scales by the
     * width only (`container-type: inline-size`, `cqi` instead of `cqmin`); the host measures it with a
     * `ResizeObserver` and sizes its widget, tile or card to it
     */
    autoHeight?: boolean;
}

/** What the module of a web component may export: older components bring their manifest so, not as a file */
export interface WebComponentModule {
    manifest?: WebComponentManifest;
}

/** Where a web component is described */
export interface WebComponentSource {
    /** Absolute URL of the manifest file (`.json`), or of a module that exports its manifest (`.js`) */
    url: string;
    /** The adapter that brings it, or empty if the host brings it itself */
    adapter: string;
    /** Version of that adapter */
    version: string;
}

/**
 * A web component whose manifest was read. Its element is defined only after `importWebComponent()` - a component
 * that comes as a module exporting its manifest, at once
 */
export interface LoadedWebComponent extends WebComponentSource {
    manifest: WebComponentManifest;
    /** Absolute URL of the module that defines the element */
    moduleUrl: string;
}

/** A file of the manifest of a component in the file storage of ioBroker - readable without web or admin */
export interface WebComponentFile {
    /** The adapter that brings it */
    adapter: string;
    /** Version of that adapter */
    version: string;
    /** The file storage of its admin folder: `<adapter>.admin` */
    id: string;
    /** Path of the file in it, e.g. `webcomponents/my-tile.json` */
    fileName: string;
}

/**
 * An entry of `common.webComponents` with a short form of its manifest: what a host needs to list the component
 * while its adapter is not installed - the repository has it, the manifest file not. Generated from the manifest by
 * `syncWebComponentEntries` (CLI: `iob-web-components sync-io-package`), never written by hand. Settings and
 * description are left out on purpose, as `common` is copied into every instance object
 */
export interface WebComponentEntry {
    /** The manifest file (`.json`), relative to the admin folder of the adapter, like a plain entry */
    manifest: string;
    /** Name of the custom element, as in the manifest */
    tag: string;
    /** Name of the component, as in the manifest */
    name: WebComponentText;
    /** Picture of the component, as in the manifest, relative to the manifest file. A `data:` URL is left out */
    icon?: string;
    /** The size the element looks best in, as in the manifest */
    size?: WebComponentSize;
}

/** An entry of `common.webComponents`: the path of a manifest file (or of an older module), or the short form */
export type WebComponentIoPackageEntry = string | WebComponentEntry;
