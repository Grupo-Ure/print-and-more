/**
 * The single registry of `data-testid` values, imported by both sides:
 *
 *   component:   <Input data-testid={TEST_IDS.login.email} />
 *   page object: page.getByTestId(TEST_IDS.login.email)
 *
 * Pure constants only — the app bundles this file, so nothing from
 * Playwright, Node or React may be imported here.
 *
 * Shape mirrors the page objects under e2e/pom: page → section → element.
 * Values are kebab-case and prefixed by their path so they are unique in the
 * DOM. Repeated elements (a row per order, a button per department) share one
 * ID and carry the instance key in a data attribute, noted per entry.
 */
export const TEST_IDS = {
  login: {
    root: 'login-form',
    email: 'login-email',
    password: 'login-password',
    submit: 'login-submit',
    google: 'login-google',
    error: 'login-error',
  },

  navbar: {
    root: 'navbar',
    /** One per view; `data-view` = AppView. */
    link: 'navbar-link',
    userMenu: {
      trigger: 'navbar-user-menu-trigger',
      content: 'navbar-user-menu-content',
      name: 'navbar-user-menu-name',
      email: 'navbar-user-menu-email',
      role: 'navbar-user-menu-role',
      profile: 'navbar-user-menu-profile',
      releaseNotes: 'navbar-user-menu-release-notes',
      /** Rendered for admins only. */
      auditExport: 'navbar-user-menu-audit-export',
      signOut: 'navbar-user-menu-sign-out',
    },
  },

  /** The app-wide `useConfirm()` dialog. */
  confirmDialog: {
    root: 'confirm-dialog',
    title: 'confirm-dialog-title',
    confirm: 'confirm-dialog-confirm',
    cancel: 'confirm-dialog-cancel',
  },

  toast: {
    container: 'toast-container',
    /** `data-type` = error | success | info. */
    item: 'toast-item',
    close: 'toast-close',
  },

  accessDenied: {
    root: 'access-denied',
    backToOrders: 'access-denied-back-to-orders',
  },

  orders: {
    /** Centre column while no order is selected. */
    welcome: 'orders-welcome',
    releaseHighlights: 'orders-welcome-release-highlights',
    releaseNotesLink: 'orders-welcome-release-notes-link',

    sidebar: {
      root: 'orders-sidebar',
      searchToggle: 'orders-sidebar-search-toggle',
      statusFilterToggle: 'orders-sidebar-status-filter-toggle',
      departmentFilterToggle: 'orders-sidebar-department-filter-toggle',
      deadlineFilterToggle: 'orders-sidebar-deadline-filter-toggle',
      /** Carries `aria-pressed`: on = archived orders listed too. */
      archivedToggle: 'orders-sidebar-archived-toggle',
      searchInput: 'orders-sidebar-search-input',
      clearSearch: 'orders-sidebar-clear-search',
      /** One popover per filter group, each opened by its own header toggle. */
      filters: {
        status: {
          root: 'orders-sidebar-filters-status',
          allStatuses: 'orders-sidebar-filters-status-all',
          /** One per order status; `data-status` = OrderStatus. */
          status: 'orders-sidebar-filters-status-option',
          reset: 'orders-sidebar-filters-status-reset',
        },
        department: {
          root: 'orders-sidebar-filters-department',
          /** One per department; `data-department` = Department. */
          option: 'orders-sidebar-filters-department-option',
          reset: 'orders-sidebar-filters-department-reset',
        },
        deadline: {
          root: 'orders-sidebar-filters-deadline',
          deadlineFrom: 'orders-sidebar-filters-deadline-from',
          deadlineTo: 'orders-sidebar-filters-deadline-to',
          intakeFrom: 'orders-sidebar-filters-intake-from',
          intakeTo: 'orders-sidebar-filters-intake-to',
          reset: 'orders-sidebar-filters-deadline-reset',
        },
      },
      list: 'orders-sidebar-list',
      empty: 'orders-sidebar-empty',
      /** One per order; `data-order-id`. */
      row: 'orders-sidebar-row',
      rowNumber: 'orders-sidebar-row-number',
      rowCustomer: 'orders-sidebar-row-customer',
      rowDeadline: 'orders-sidebar-row-deadline',
      rowStatus: 'orders-sidebar-row-status',
      rowMenuTrigger: 'orders-sidebar-row-menu-trigger',
      rowMenuDuplicate: 'orders-sidebar-row-menu-duplicate',
      rowMenuDelete: 'orders-sidebar-row-menu-delete',
      newOrderButton: 'orders-sidebar-new-order',
    },

    newOrderDialog: {
      root: 'new-order-dialog',
      error: 'new-order-dialog-error',
      customerSearch: 'new-order-dialog-customer-search',
      /** One per result; `data-customer-id`. */
      customerOption: 'new-order-dialog-customer-option',
      newCustomer: 'new-order-dialog-new-customer',
      selectedCustomer: 'new-order-dialog-selected-customer',
      editCustomer: 'new-order-dialog-edit-customer',
      changeCustomer: 'new-order-dialog-change-customer',
      cancel: 'new-order-dialog-cancel',
      submit: 'new-order-dialog-submit',
    },

    customerDialog: {
      root: 'customer-dialog',
      error: 'customer-dialog-error',
      name: 'customer-dialog-name',
      email: 'customer-dialog-email',
      phone: 'customer-dialog-phone',
      note: 'customer-dialog-note',
      addressToggle: 'customer-dialog-address-toggle',
      street: 'customer-dialog-street',
      houseNumber: 'customer-dialog-house-number',
      postalCode: 'customer-dialog-postal-code',
      city: 'customer-dialog-city',
      /** The notice under the email field while the stored address, which bounced, is still in it. */
      emailBounced: 'customer-dialog-email-bounced',
      /** The notice under the phone field while neither an email nor a phone is entered. */
      contactRequired: 'customer-dialog-contact-required',
      cancel: 'customer-dialog-cancel',
      submit: 'customer-dialog-submit',
    },

    duplicateDialog: {
      root: 'duplicate-dialog',
      selectAll: 'duplicate-dialog-select-all',
      /** One per product; `data-product-id`. */
      product: 'duplicate-dialog-product',
      deadline: 'duplicate-dialog-deadline',
      error: 'duplicate-dialog-error',
      cancel: 'duplicate-dialog-cancel',
      submit: 'duplicate-dialog-submit',
    },

    details: {
      root: 'order-details',
      header: {
        orderNumber: 'order-header-number',
        totalTime: 'order-header-total-time',
        quoteNotice: 'order-header-quote-notice',
        doneNotice: 'order-header-done-notice',
        reopen: 'order-header-reopen',
        /** The single forward lifecycle action; `data-target` = target OrderStatus. */
        lifecycle: 'order-header-lifecycle',
        archive: 'order-header-archive',
        cancel: 'order-header-cancel',
        customerName: 'order-header-customer-name',
        editCustomer: 'order-header-edit-customer',
        customerEmail: 'order-header-customer-email',
        /** The flag beside the email while a mail to it has bounced (`customers.email_bounced_at`). */
        emailBounced: 'order-header-email-bounced',
        customerPhone: 'order-header-customer-phone',
        customerAddress: 'order-header-customer-address',
        copyOrderNumber: 'order-header-copy-order-number',
        copyCustomerEmail: 'order-header-copy-customer-email',
        copyCustomerPhone: 'order-header-copy-customer-phone',
        copyCustomerAddress: 'order-header-copy-customer-address',
      },
      settings: {
        root: 'order-settings',
        deadline: 'order-settings-deadline',
        /** The deadline's calendar popover; day cells inside carry `data-day` = ISO date (react-day-picker). */
        deadlineCalendar: 'order-settings-deadline-calendar',
        delivery: 'order-settings-delivery',
        priority: 'order-settings-priority',
        payment: 'order-settings-payment',
      },
      tabs: {
        products: 'order-tab-products',
        history: 'order-tab-history',
        emails: 'order-tab-emails',
      },
      history: {
        root: 'order-history',
        list: 'order-history-list',
        /** One per entry; `data-event-type` = history_event. */
        item: 'order-history-item',
        empty: 'order-history-empty',
        /** Shown instead of the list while the filters leave no entry. */
        noMatch: 'order-history-no-match',
        filters: {
          /** The date range trigger; `data-from` / `data-to` = the range, `YYYY-MM-DD`. */
          dateRange: 'order-history-filter-date-range',
          /** The range calendar's popover. */
          dateRangeCalendar: 'order-history-filter-date-range-calendar',
          /** The user picker; `data-value` = the user id while one is picked. */
          user: 'order-history-filter-user',
          userAll: 'order-history-filter-user-all',
          /** One per user; `data-user-id`. */
          userOption: 'order-history-filter-user-option',
          /** `data-value` = the product id while one is picked. */
          product: 'order-history-filter-product',
          productAll: 'order-history-filter-product-all',
          /** One per product; `data-product-id`. */
          productOption: 'order-history-filter-product-option',
          /** `data-value` = the history_event while one is picked. */
          event: 'order-history-filter-event',
          eventAll: 'order-history-filter-event-all',
          /** One per event type the history holds; `data-event-type`. */
          eventOption: 'order-history-filter-event-option',
          /** Clears every filter; shown while one is set. */
          clear: 'order-history-filter-clear',
        },
      },
      emails: {
        root: 'order-emails',
        empty: 'order-emails-empty',
        /** One per mail waiting on the queue; `data-msg-id` = queue message id, `data-template`. */
        queuedItem: 'order-emails-queued-item',
        /** One per mail that went out; `data-sent-email-id` = sent_emails.id, `data-template`. */
        sentItem: 'order-emails-sent-item',
        /** Opens the sent mail's body; inside a sent item. */
        viewSent: 'order-emails-view-sent',
        /** One per mail given up on; `data-history-id` = the EMAIL_FAILED entry's id. */
        failedItem: 'order-emails-failed-item',
        /** The dialog showing a sent mail as it went out. */
        sentDialog: 'order-emails-sent-dialog',
        /** Shown instead of the groups while the filters leave no mail. */
        noMatch: 'order-emails-no-match',
        filters: {
          /** The date range trigger; `data-from` / `data-to` = the range, `YYYY-MM-DD`. */
          dateRange: 'order-emails-filter-date-range',
          /** The range calendar's popover. */
          dateRangeCalendar: 'order-emails-filter-date-range-calendar',
          /** `data-value` = the product id while one is picked. */
          product: 'order-emails-filter-product',
          productAll: 'order-emails-filter-product-all',
          /** One per product; `data-product-id`. */
          productOption: 'order-emails-filter-product-option',
          /** Clears every filter; shown while one is set. */
          clear: 'order-emails-filter-clear',
        },
      },
    },

    productList: {
      root: 'product-list',
      /** Opens the add-product menu, which lists the departments. */
      addProductMenu: 'product-list-add-product-menu',
      /**
       * One per department in the open menu; `data-department` = Department.
       * Unfolds that department's types, or starts the draft straight away
       * when it offers a single type. Portalled, so not under the list root.
       */
      addProduct: 'product-list-add-product',
      /** One per product type of the opened department; `data-type`. Portalled, so not under the list root. */
      addProductType: 'product-list-add-product-type',
      /** The unsaved product's row; `data-department`, `data-type`. */
      draftRow: 'product-list-draft-row',
      list: 'product-list-rows',
      empty: 'product-list-empty',
      /** One per product; `data-product-id`, `data-status` = ProductStatus. */
      row: 'product-list-row',
      rowMissingInfo: 'product-list-row-missing-info',
      rowHighPriority: 'product-list-row-high-priority',
      rowDeadlineMissed: 'product-list-row-deadline-missed',
      contextMenu: {
        advance: 'product-context-menu-advance',
        delete: 'product-context-menu-delete',
        cancel: 'product-context-menu-cancel',
      },
    },

    /**
     * The unsaved product in the detail pane: the chosen type's own form, no
     * workflow header and no tabs. Carries `data-department` and `data-type`;
     * the form inside carries the Basic info tab's field/submit/cancel ids.
     */
    productDraft: {
      root: 'product-draft',
      title: 'product-draft-title',
    },

    productDetail: {
      root: 'product-detail',
      title: 'product-detail-title',
      assignee: 'product-detail-assignee',
      /** One per user in the assignee picker's open list; `data-user-id`. */
      assigneeOption: 'product-detail-assignee-option',
      assigneeHint: 'product-detail-assignee-hint',
      /** `data-status` = ProductStatus. */
      status: 'product-detail-status',
      /** Opens the header's menu, which holds the PDF and the delete-or-cancel action. */
      actionsMenu: 'product-detail-actions-menu',
      pdfButton: 'product-detail-pdf',
      deleteButton: 'product-detail-delete',
      cancelButton: 'product-detail-cancel',
      release: {
        /** `data-target` = target ProductStatus. */
        button: 'product-release-button',
        menuTrigger: 'product-release-menu-trigger',
        forceItem: 'product-release-force-item',
        dialog: {
          root: 'product-force-release-dialog',
          reason: 'product-force-release-dialog-reason',
          cancel: 'product-force-release-dialog-cancel',
          submit: 'product-force-release-dialog-submit',
        },
      },
      /**
       * `data-kind` = done | awaiting-approval | approval-blocked | shortage | production.
       */
      banner: {
        root: 'product-banner',
        backToPrepress: 'product-banner-back-to-prepress',
        /** The note the newest approval round closed with (a request for changes), while it blocks the release. */
        approvalNote: 'product-banner-approval-note',
      },
      tabs: {
        basicInfo: 'product-tab-basic-info',
        timeLogs: 'product-tab-time-logs',
        settings: 'product-tab-settings',
        files: 'product-tab-files',
      },
      /** The Basic info tab: the product's own per-type form, read-only until edited. */
      basicInfo: {
        root: 'product-basic-info',
        edit: 'product-basic-info-edit',
        /** One per form input, whatever the product type; `data-field` = the form field name. */
        field: 'product-basic-info-field',
        submit: 'product-basic-info-submit',
        cancel: 'product-basic-info-cancel',
        /** The textile batch editor: guided garment rows and designs. */
        textile: {
          garments: 'product-basic-info-textile-garments',
          /** One per garment line; the instance is picked by position (the rows carry no stable key). */
          garmentRow: 'product-basic-info-textile-garment-row',
          /** The full-width *Add another garment* button; absent while a row is still being picked. */
          addGarment: 'product-basic-info-textile-add-garment',
          removeGarment: 'product-basic-info-textile-remove-garment',
          /** One quantity input per size of the row's model/colour; `data-variant-id`. */
          sizeQuantity: 'product-basic-info-textile-size-quantity',
          /** Switches a garment row between the catalog cascade and free text. */
          freeTextToggle: 'product-basic-info-textile-free-text-toggle',
          /**
           * One per option of a guided step (brand, model, colour, placement,
           * size); `data-step` names the step, `data-value` the option.
           */
          stepOption: 'product-basic-info-textile-step-option',
          /** A pick already made in a guided step, in the row's trail; `data-step`. Clicking it reopens the step. */
          stepPick: 'product-basic-info-textile-step-pick',
          designs: 'product-basic-info-textile-designs',
          /** One per design; picked by position, like the garment rows. `data-design-type` = FILE | TEXT. */
          designRow: 'product-basic-info-textile-design-row',
          /** The text tab's add button; artwork is applied through the other two tabs. */
          addDesign: 'product-basic-info-textile-add-design',
          removeDesign: 'product-basic-info-textile-remove-design',
          /** The picker's own *Text* tab, the one source that is not a file. */
          pickerTextTab: 'product-basic-info-textile-picker-text-tab',
          /** The text tab's input; Enter or the add button adds the design. */
          pickerText: 'product-basic-info-textile-picker-text',
        },
        /** Beside the files (the Files field, or a textile batch's designs) in pre-press: switches to the Files tab. */
        requestApproval: 'product-basic-info-request-approval',
        /** The Files field of every non-textile form: the picked chips plus the shared picker. */
        files: {
          root: 'product-basic-info-files',
          /** One per picked file; `data-file-id`. */
          chip: 'product-basic-info-files-chip',
          /** Unpicks the chip's file. */
          chipRemove: 'product-basic-info-files-chip-remove',
        },
      },
      settings: {
        root: 'product-settings',
        separateDeadline: 'product-settings-separate-deadline',
        deadline: 'product-settings-deadline',
        separateDelivery: 'product-settings-separate-delivery',
        delivery: 'product-settings-delivery',
        separatePriority: 'product-settings-separate-priority',
        priority: 'product-settings-priority',
      },
      timeLogs: {
        root: 'time-logs',
        total: 'time-logs-total',
        list: 'time-logs-list',
        empty: 'time-logs-empty',
        /** One per log; `data-log-id`. */
        item: 'time-logs-item',
        itemDelete: 'time-logs-item-delete',
        minutes: 'time-logs-minutes',
        onBehalfOf: 'time-logs-on-behalf-of',
        submit: 'time-logs-submit',
      },
      /** The quick-log widget at the bottom of the Basic info tab (not shown while the product is in setup, nor once it is DONE). */
      quickTimeLog: {
        root: 'quick-time-log',
        /** Carries `data-minutes` = the product's total. */
        total: 'quick-time-log-total',
        minutes: 'quick-time-log-minutes',
        onBehalfOf: 'quick-time-log-on-behalf-of',
        submit: 'quick-time-log-submit',
        /** Switches to the Time logs tab. */
        showAll: 'quick-time-log-show-all',
      },
      /**
       * The product's Files tab: the product's own files (with the approval
       * request) or the whole order's, shown from the product so the
       * production view has them too. `data-scope` = product | order.
       */
      files: {
        root: 'order-files',
        /** The *This product* / *Whole order* switch; one button per scope, `data-scope`, `data-active`. */
        scope: 'order-files-scope',
        addFiles: 'order-files-add',
        error: 'order-files-error',
        list: 'order-files-list',
        /** One per file; `data-file-id`. */
        item: 'order-files-item',
        /** The row's checkbox in the product scope; `data-state` = checked | unchecked. */
        itemSelect: 'order-files-item-select',
        /** Opens the approval request dialog; product scope only, enabled in pre-press. */
        requestApproval: 'order-files-request-approval',
        /** The product's approval rounds, newest first. */
        requests: {
          root: 'approval-requests',
          empty: 'approval-requests-empty',
          /** One per round; `data-request-id`, `data-round`, `data-status` = approval_request_status. */
          row: 'approval-requests-row',
          /** The round's details, opened by clicking its row; `data-request-id`. */
          details: 'approval-requests-details',
          /** One per file of the round, in its details; `data-file-id`. */
          file: 'approval-requests-file',
          /** Who recorded the answer or withdrew the round, in its details; `data-user-name`. */
          settledBy: 'approval-requests-settled-by',
          approve: 'approval-requests-approve',
          requestChanges: 'approval-requests-request-changes',
          withdraw: 'approval-requests-withdraw',
        },
        /** The dialog that records the customer's answer by hand; `data-decision` = APPROVED | CHANGES_REQUESTED. */
        answerDialog: {
          root: 'approval-answer-dialog',
          note: 'approval-answer-dialog-note',
          cancel: 'approval-answer-dialog-cancel',
          submit: 'approval-answer-dialog-submit',
        },
        /** The dialog that sends a round. */
        requestDialog: {
          root: 'approval-request-dialog',
          /** One per file offered; `data-file-id`, `data-state` = checked | unchecked. */
          file: 'approval-request-dialog-file',
          /** The checkbox inside a file's row. */
          fileSelect: 'approval-request-dialog-file-select',
          message: 'approval-request-dialog-message',
          /** *Email the customer*; `data-state` = checked | unchecked. */
          mailed: 'approval-request-dialog-mailed',
          /** The stock warning; one `shortage` per short target, `data-target-id`. */
          shortages: 'approval-request-dialog-shortages',
          shortage: 'approval-request-dialog-shortage',
          /** Shown in a plain browser tab, where the files cannot be read. */
          desktopRequired: 'approval-request-dialog-desktop-required',
          error: 'approval-request-dialog-error',
          cancel: 'approval-request-dialog-cancel',
          /** `data-anyway` while the dialog warns of a shortage (*Send anyway*). */
          submit: 'approval-request-dialog-submit',
        },
        /** The display name — a static span, or the input while editing. */
        itemName: 'order-files-item-name',
        /** The pencil button that switches the name to its input. */
        itemEditName: 'order-files-item-edit-name',
        itemRole: 'order-files-item-role',
        itemRemove: 'order-files-item-remove',
        itemPath: 'order-files-item-path',
      },
    },
  },

  /** The Production page: the cross-order product feed. */
  production: {
    root: 'production-page',
    /** Main area while no product is selected. */
    placeholder: 'production-placeholder',
    /** Main area with a product selected: the order strip plus the product detail (`orders.productDetail`); `data-order-id`, `data-product-id`. */
    productPanel: {
      root: 'production-product-panel',
      orderNumber: 'production-product-panel-order-number',
      customerName: 'production-product-panel-customer-name',
      openInOrders: 'production-product-panel-open-in-orders',
    },
    sidebar: {
      root: 'production-sidebar',
      /** The assignee combobox trigger; `data-value` = users.id, absent while every product is shown. */
      assigneeFilter: 'production-sidebar-assignee-filter',
      /** The list's "everyone" option (clears the filter). */
      assigneeFilterEveryone: 'production-sidebar-assignee-filter-everyone',
      /** One per user in the list; `data-user-id`. */
      assigneeFilterUser: 'production-sidebar-assignee-filter-user',
      /** States what the feed shows: every product, or the products of the chosen user. */
      assigneeFilterCaption: 'production-sidebar-assignee-filter-caption',
      list: 'production-sidebar-list',
      /** Header above each priority group, shown only while the list holds high-priority products; `data-priority` = HIGH | NORMAL. */
      priorityGroup: 'production-sidebar-priority-group',
      empty: 'production-sidebar-empty',
      /** One per product; `data-product-id`, `data-order-id`, `data-status` = ProductStatus, `data-department`, `data-new` while marked new. */
      row: 'production-sidebar-row',
      /** The "New" pill on a product that entered the list while the page was open and has not been clicked. */
      rowNew: 'production-sidebar-row-new',
      rowMissingInfo: 'production-sidebar-row-missing-info',
      rowDeadlineMissed: 'production-sidebar-row-deadline-missed',
      rowProductNumber: 'production-sidebar-row-product-number',
      rowCustomer: 'production-sidebar-row-customer',
      rowDeadline: 'production-sidebar-row-deadline',
      /** `data-status` = ProductStatus. */
      rowStatus: 'production-sidebar-row-status',
      /** `data-user-id` = assignee, or absent while unassigned. */
      rowAssignee: 'production-sidebar-row-assignee',
    },
  },

  /**
   * The shared file picker: the textile editor's design picker and the Files
   * field of every other product form. A host's own tab (textile's *Text*)
   * carries an ID from that host's group.
   */
  filePicker: {
    root: 'file-picker',
    /** The full-width button the picker folds into once the host holds a file. */
    expand: 'file-picker-expand',
    dropTab: 'file-picker-drop-tab',
    filesTab: 'file-picker-files-tab',
    /** Click to browse, or drop files on it; every file linked is picked. */
    dropZone: 'file-picker-drop-zone',
    /** One per order file on the files tab; `data-file-id`. Disabled once the host has it. */
    file: 'file-picker-file',
  },

  /** Shared by the stamp and textile stock pages. */
  stock: {
    root: 'stock-page',
    table: {
      root: 'stock-table',
      /** One per row; `data-row-id` = model / variant id. */
      row: 'stock-table-row',
      /** The row's stock figure; `data-stock` = the number shown (available stock on the textile page). */
      rowStock: 'stock-table-row-stock',
      empty: 'stock-table-empty',
    },
    booking: {
      quantity: 'stock-booking-quantity',
      increase: 'stock-booking-increase',
      decrease: 'stock-booking-decrease',
      error: 'stock-booking-error',
    },
    reorderDialog: { root: 'stock-reorder-dialog' },
    movementsButton: 'stock-movements-button',
    movementsDialog: { root: 'stock-movements-dialog' },
  },

  stampStock: {
    newModel: 'stamp-stock-new-model',
    search: 'stamp-stock-search',
    typeFilter: 'stamp-stock-type-filter',
    colourFilter: 'stamp-stock-colour-filter',
    showInactive: 'stamp-stock-show-inactive',
    reorder: 'stamp-stock-reorder',
    rowEdit: 'stamp-stock-row-edit',
    rowToggleActive: 'stamp-stock-row-toggle-active',
    modelDialog: {
      root: 'stamp-model-dialog',
      cancel: 'stamp-model-dialog-cancel',
      save: 'stamp-model-dialog-save',
    },
  },

  textileStock: {
    search: 'textile-stock-search',
    brandFilter: 'textile-stock-brand-filter',
    withSamples: 'textile-stock-with-samples',
    reorder: 'textile-stock-reorder',
    masterData: 'textile-stock-master-data',
    backToStock: 'textile-stock-back-to-stock',
  },

  /** The Settings page (admins): a section sidebar plus the active section. */
  settings: {
    root: 'settings-page',
    /** One per section; `data-section` = SettingsSection, `aria-current="page"` when active. */
    sectionLink: 'settings-section-link',
    userManagement: {
      root: 'user-management',
      create: 'user-management-create',
      table: 'user-management-table',
      /** One per user; `data-user-id`. */
      row: 'user-management-row',
      rowRole: 'user-management-row-role',
      rowRoleBadge: 'user-management-row-role-badge',
      /** The developer switch; `data-state` = checked | unchecked (Radix). */
      rowDeveloper: 'user-management-row-developer',
      rowDelete: 'user-management-row-delete',
      createDialog: {
        root: 'create-account-dialog',
        name: 'create-account-dialog-name',
        email: 'create-account-dialog-email',
        password: 'create-account-dialog-password',
        role: 'create-account-dialog-role',
        cancel: 'create-account-dialog-cancel',
        submit: 'create-account-dialog-submit',
      },
    },
    departments: {
      root: 'department-settings',
      /** One per department; `data-department` = Department. */
      row: 'department-settings-row',
      /** The pre-press default combobox trigger; `data-value` = users.id, absent while unset. */
      rowPrepressAssignee: 'department-settings-row-prepress-assignee',
      /** The production default combobox trigger; `data-value` = users.id, absent while unset. */
      rowProductionAssignee: 'department-settings-row-production-assignee',
      /** A user option in either combobox's list; carries `data-user-id`. */
      rowAssigneeUserOption: 'department-settings-row-assignee-user',
      /** The "Unassigned" option in either combobox's list. */
      rowAssigneeEmptyOption: 'department-settings-row-assignee-unassigned',
    },
    emails: {
      root: 'email-settings',
      /** Shown instead of the rows while no template has a row. */
      empty: 'email-settings-empty',
      /** One per email_settings row; `data-template` = the template's folder name. */
      row: 'email-settings-row',
      /** Opens the row's wording dialog. */
      rowEditWording: 'email-settings-row-edit-wording',
      /** The on/off switch; `data-state` = checked | unchecked (Radix), the stored value. */
      rowEnabled: 'email-settings-row-enabled',
      /** Days before the first send; `data-value` = the stored delay_days. */
      rowDelay: 'email-settings-row-delay',
      /** Days between repeats; `data-value` = the stored repeat_days, empty while it does not repeat. */
      rowRepeat: 'email-settings-row-repeat',
      /** Most sends of one mail; `data-value` = the stored max_sends. */
      rowMaxSends: 'email-settings-row-max-sends',
      wordingDialog: {
        /** `data-template` = the mail whose wording is open. */
        root: 'email-wording-dialog',
        subject: 'email-wording-dialog-subject',
        body: 'email-wording-dialog-body',
        /** One per slot the mail offers; `data-placeholder` = its name. Inserts it at the cursor. */
        placeholder: 'email-wording-dialog-placeholder',
        /** Why the wording was refused; shown only then. */
        error: 'email-wording-dialog-error',
        cancel: 'email-wording-dialog-cancel',
        submit: 'email-wording-dialog-submit',
      },
    },
    approval: {
      root: 'approval-settings',
      /** Days an approval link stays valid; `data-value` = the stored expiry_days. */
      expiryDays: 'approval-settings-expiry-days',
      /** Days proof copies are kept after billing; `data-value` = the stored retention_days. */
      retentionDays: 'approval-settings-retention-days',
    },
    translations: {
      root: 'translation-settings',
      search: 'translation-settings-search',
      /** `data-value` = the area picked, `ALL` while none is. */
      area: 'translation-settings-area',
      /** Narrows the list to the texts with a changed German; `data-state` = checked | unchecked (Radix). */
      changedOnly: 'translation-settings-changed-only',
      /** How many texts match; `data-count`. */
      count: 'translation-settings-count',
      /** Shown instead of the rows while nothing matches. */
      empty: 'translation-settings-empty',
      /** One per text shown; `data-key` = the text's key, `data-changed` = true | false. */
      row: 'translation-settings-row',
      /** The row's German as the app shows it now. */
      rowGerman: 'translation-settings-row-german',
      /** Where the text appears, in the admin's language. */
      rowWhere: 'translation-settings-row-where',
      /** Opens the row's dialog. */
      rowChange: 'translation-settings-row-change',
      dialog: {
        /** `data-key` = the text whose German is open. */
        root: 'translation-dialog',
        german: 'translation-dialog-german',
        /** Why the wording was refused; shown only then. */
        error: 'translation-dialog-error',
        /** Shown only while the text has a changed German. */
        putBack: 'translation-dialog-put-back',
        cancel: 'translation-dialog-cancel',
        submit: 'translation-dialog-submit',
      },
    },
    records: {
      root: 'record-retention-settings',
      /** Years every record is kept after the end of its last change's year; `data-value` = the stored retention_years. */
      retentionYears: 'record-retention-settings-retention-years',
      /** What the next run would erase; `data-orders`, `data-customers`, `data-stock-bookings`, `data-emails` = the counts, empty while loading. */
      nextRun: 'record-retention-settings-next-run',
      /** When the erasure last ran; `data-ran-at` = the run's time, empty before the first run. */
      lastRun: 'record-retention-settings-last-run',
      /** The runs that erased something, newest first. */
      runs: {
        root: 'record-erasure-runs',
        /** Shown instead of the rows while no run has erased anything. */
        empty: 'record-erasure-runs-empty',
        /**
         * One per run that erased something; `data-run-id`, `data-ran-at`, and
         * `data-orders`, `data-products`, `data-files`, `data-customers`,
         * `data-stock-bookings`, `data-emails`, `data-history-entries` = its counts.
         */
        row: 'record-erasure-runs-row',
      },
    },
    /** Every number field carries `data-value` = the stored value; every text field `data-value` = the stored text, empty while unset. */
    backups: {
      root: 'backup-settings',
      /** The on/off switch; `data-state` = checked | unchecked (Radix), the stored value. */
      enabled: 'backup-settings-enabled',
      dumpIntervalDays: 'backup-settings-dump-interval-days',
      leaseMinutes: 'backup-settings-lease-minutes',
      reannounceMinutes: 'backup-settings-reannounce-minutes',
      startWaitMinutes: 'backup-settings-start-wait-minutes',
      holdingRetentionDays: 'backup-settings-holding-retention-days',
      undeliveredAlertDays: 'backup-settings-undelivered-alert-days',
      missingBackupAlertDays: 'backup-settings-missing-backup-alert-days',
      weeklyRetentionDays: 'backup-settings-weekly-retention-days',
      monthlyRetentionYears: 'backup-settings-monthly-retention-years',
      /** The section's two tabs: the settings (default) and the list of backups. */
      tabs: {
        settings: 'backup-settings-tab-settings',
        jobs: 'backup-settings-tab-jobs',
      },
      /** Opens the system's folder dialog; the picked folder fills the three share fields below. */
      browseShare: 'backup-settings-browse-share',
      shareServer: 'backup-settings-share-server',
      shareName: 'backup-settings-share-name',
      shareFolder: 'backup-settings-share-folder',
      /** The list of every backup ever made, on the All backups tab; loads a page at a time as it is scrolled. */
      jobs: {
        root: 'backup-jobs',
        /** Shown instead of the rows while no backup has been made. */
        empty: 'backup-jobs-empty',
        /** One per backup_jobs row; `data-job-id`, `data-state` = WAITING | TAKEN | DELIVERED. */
        row: 'backup-jobs-row',
        /** The machine holding the claim, or the last one to hold it. */
        rowTakenBy: 'backup-jobs-row-taken-by',
        /** The machine that brought it to the shop folder; empty until delivered. */
        rowDeliveredBy: 'backup-jobs-row-delivered-by',
        /** Failed deliveries; `data-value` = attempts. */
        rowAttempts: 'backup-jobs-row-attempts',
        /** Why the last delivery failed; empty when none has. */
        rowLastError: 'backup-jobs-row-last-error',
        /** Whether the online copy is still kept; `data-purged` = true | false. */
        rowHoldingCopy: 'backup-jobs-row-holding-copy',
        /** Whether the file is still in the shop folder; `data-removed` = true | false, empty until delivered. Names the machine that deleted it. */
        rowShopCopy: 'backup-jobs-row-shop-copy',
        /** On a job not yet delivered, made longer ago than the undelivered alert threshold; `data-days` = days since it was made. */
        rowUndeliveredFlag: 'backup-jobs-row-undelivered-flag',
        /** On the newest job, made longer ago than the missing-backup alert threshold; `data-days` = days since it was made. */
        rowMissingFlag: 'backup-jobs-row-missing-flag',
      },
      /** This machine: its name and whether it can reach the shop folder now. */
      machine: {
        root: 'backup-machine',
        name: 'backup-machine-name',
        /** `data-reachable` = true | false. */
        status: 'backup-machine-status',
        path: 'backup-machine-path',
      },
    },
  },

  /** The admins' History page: every entry, whatever it concerns. */
  historyPage: {
    root: 'history-page',
    list: 'history-page-list',
    /** One per entry; `data-event-type` = history_event, `data-history-id` = history.id. */
    item: 'history-page-item',
    /** What the entry concerns, beside its sentence; `data-record-kind` = order | customer | stockItem | file. */
    record: 'history-page-record',
    empty: 'history-page-empty',
    /** Shown instead of the list while the filters leave no entry. */
    noMatch: 'history-page-no-match',
    filters: {
      /** The date range trigger; `data-from` / `data-to` = the range, `YYYY-MM-DD`. */
      dateRange: 'history-page-filter-date-range',
      /** The range calendar's popover. */
      dateRangeCalendar: 'history-page-filter-date-range-calendar',
      /** The person picker; `data-value` = the user id while one is picked. */
      user: 'history-page-filter-user',
      userAll: 'history-page-filter-user-all',
      /** One per user; `data-user-id`. */
      userOption: 'history-page-filter-user-option',
      /** `data-value` = the history_event while one is picked. */
      event: 'history-page-filter-event',
      eventAll: 'history-page-filter-event-all',
      /** One per event type; `data-event-type`. */
      eventOption: 'history-page-filter-event-option',
      /** The record picker; `data-value` = the record id, `data-record-kind` = its kind, while one is picked. */
      record: 'history-page-filter-record',
      /** The search field in the record picker's popover. */
      recordSearch: 'history-page-filter-record-search',
      recordAll: 'history-page-filter-record-all',
      /** One per record found; `data-record-id`, `data-record-kind`. */
      recordOption: 'history-page-filter-record-option',
      /** Clears every filter; shown while one is set. */
      clear: 'history-page-filter-clear',
    },
  },

  profilePage: {
    /** The language select; `data-value` = AppLanguage. */
    language: 'profile-page-language',
    /** One per language, in the opened select; `data-language` = AppLanguage. */
    languageOption: 'profile-page-language-option',
  },

  releaseNotesPage: {
    root: 'release-notes-page',
    /** One per feature line, in the sidebar; `data-line` = the line (e.g. "1.10"). */
    sidebarRow: 'release-notes-sidebar-row',
    /** The selected release's detail pane. */
    detail: 'release-notes-detail',
  },

  /** The Business Audit Export page (admins). */
  auditExportPage: {
    root: 'audit-export-page',
    /** The period's trigger; `data-from` / `data-to` = the period, `YYYY-MM-DD`. */
    period: 'audit-export-page-period',
    /** The period's calendar popover, with month and year selects in its captions. */
    periodCalendar: 'audit-export-page-period-calendar',
    /** One checkbox per group; `data-group` = the group's key. */
    group: 'audit-export-page-group',
    /** Shown while a group is left out. */
    narrowed: 'audit-export-page-narrowed',
    /** One button per file format; `data-format` = the format, `aria-pressed` on the chosen one. */
    format: 'audit-export-page-format',
    exportButton: 'audit-export-page-export',
    /** After an export: what the file held; `data-entries` = how many entries. */
    result: 'audit-export-page-result',
  },
} as const
