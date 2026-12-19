import type { TFunction } from 'i18next'
import { glossaryLabel } from '../i18n/glossary'
import type { OrderStatus, ProductStatus } from '../types/database'
import type { Database } from '../types/supabase'

type ApprovalRequestStatus = Database['public']['Enums']['approval_request_status']

/** A status' colours; its word is the glossary's (the label functions below). */
export type StatusMeta = {
  color: string
  /** Hover shade of `color`, for solid interactive elements (e.g. the release button). */
  hoverColor: string
  /** Tinted focus/hover treatment of `color`, for light surfaces (e.g. menu items). */
  softHoverColor: string
  /** Same hue as `color` but as a text class, for inline mentions (e.g. history sentences). */
  textColor: string
}

/** Order lifecycle (manual transitions: QUOTE → IN_PROGRESS → FINISHED → BILLED). */
export const ORDER_STATUS_META: Record<OrderStatus, StatusMeta> = {
  QUOTE:       { color: 'bg-gray-500',    hoverColor: 'hover:bg-gray-600',    softHoverColor: 'focus:bg-gray-500/10 focus:text-gray-700',       textColor: 'text-gray-600 dark:text-gray-400' },
  IN_PROGRESS: { color: 'bg-orange-500',  hoverColor: 'hover:bg-orange-600',  softHoverColor: 'focus:bg-orange-500/10 focus:text-orange-700',   textColor: 'text-orange-600 dark:text-orange-400' },
  FINISHED:    { color: 'bg-emerald-500', hoverColor: 'hover:bg-emerald-600', softHoverColor: 'focus:bg-emerald-500/10 focus:text-emerald-700', textColor: 'text-emerald-600 dark:text-emerald-400' },
  BILLED:      { color: 'bg-violet-500',  hoverColor: 'hover:bg-violet-600',  softHoverColor: 'focus:bg-violet-500/10 focus:text-violet-700',   textColor: 'text-violet-600 dark:text-violet-400' },
}

/**
 * Product production workflow (IN_SETUP → PREPRESS → IN_PRODUCTION → DONE).
 * AWAITING_APPROVAL sits between pre-press and production: the customer has
 * been asked to approve a proof, and only the request closing moves the
 * product on.
 */
export const PRODUCT_STATUS_META: Record<ProductStatus, StatusMeta> = {
  IN_SETUP:          { color: 'bg-orange-500',  hoverColor: 'hover:bg-orange-600',  softHoverColor: 'focus:bg-orange-500/10 focus:text-orange-700',   textColor: 'text-orange-600 dark:text-orange-400' },
  PREPRESS:          { color: 'bg-pink-500',    hoverColor: 'hover:bg-pink-600',    softHoverColor: 'focus:bg-pink-500/10 focus:text-pink-700',       textColor: 'text-pink-600 dark:text-pink-400' },
  AWAITING_APPROVAL: { color: 'bg-teal-500',    hoverColor: 'hover:bg-teal-600',    softHoverColor: 'focus:bg-teal-500/10 focus:text-teal-700',       textColor: 'text-teal-600 dark:text-teal-400' },
  IN_PRODUCTION:     { color: 'bg-blue-500',    hoverColor: 'hover:bg-blue-600',    softHoverColor: 'focus:bg-blue-500/10 focus:text-blue-700',       textColor: 'text-blue-600 dark:text-blue-400' },
  DONE:              { color: 'bg-emerald-500', hoverColor: 'hover:bg-emerald-600', softHoverColor: 'focus:bg-emerald-500/10 focus:text-emerald-700', textColor: 'text-emerald-600 dark:text-emerald-400' },
}

/**
 * The ordered product statuses the release action walks. AWAITING_APPROVAL is not a step on it: the release
 * never targets it, and nothing advances a waiting product by hand.
 */
export const WORKFLOW_STATUSES: ProductStatus[] = [
  'IN_SETUP',
  'PREPRESS',
  'IN_PRODUCTION',
  'DONE',
]

/**
 * A customer approval round, as the requests table on the product's Files tab
 * words it. PENDING is the open round; the other four are the ways it closes.
 */
export const APPROVAL_REQUEST_STATUS_META: Record<ApprovalRequestStatus, StatusMeta> = {
  PENDING:           { color: 'bg-teal-500',    hoverColor: 'hover:bg-teal-600',    softHoverColor: 'focus:bg-teal-500/10 focus:text-teal-700',       textColor: 'text-teal-600 dark:text-teal-400' },
  APPROVED:          { color: 'bg-emerald-500', hoverColor: 'hover:bg-emerald-600', softHoverColor: 'focus:bg-emerald-500/10 focus:text-emerald-700', textColor: 'text-emerald-600 dark:text-emerald-400' },
  CHANGES_REQUESTED: { color: 'bg-gray-500',    hoverColor: 'hover:bg-gray-600',    softHoverColor: 'focus:bg-gray-500/10 focus:text-gray-700',       textColor: 'text-gray-600 dark:text-gray-400' },
  EXPIRED:           { color: 'bg-gray-500',    hoverColor: 'hover:bg-gray-600',    softHoverColor: 'focus:bg-gray-500/10 focus:text-gray-700',       textColor: 'text-gray-600 dark:text-gray-400' },
  WITHDRAWN:         { color: 'bg-gray-500',    hoverColor: 'hover:bg-gray-600',    softHoverColor: 'focus:bg-gray-500/10 focus:text-gray-700',       textColor: 'text-gray-600 dark:text-gray-400' },
}

export function orderStatusLabel(t: TFunction, status: OrderStatus): string {
  return glossaryLabel(t, 'orderStatus', status)
}

export function productStatusLabel(t: TFunction, status: ProductStatus): string {
  return glossaryLabel(t, 'productStatus', status)
}

export function approvalRequestStatusLabel(t: TFunction, status: ApprovalRequestStatus): string {
  return glossaryLabel(t, 'approvalStatus', status)
}
