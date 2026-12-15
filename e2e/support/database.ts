import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database, Json, TablesInsert } from '../../src/types/supabase'
import type { AppLanguage, DefaultAssigneeStatus } from '../../src/types/database'
import type { ChildTable } from '../../src/types/product'
import { createHash, randomBytes } from 'node:crypto'
import { addDays } from 'date-fns'
import type { ApprovalRequestSeed } from '../fixtures/approvalRequests'
import type { AuditExportDocument, AuditExportGroup, AuditExportPeriod } from '../fixtures/auditExport'
import type { BackupDispatchSeed, RecordedBackupSeed, TestBackupDispatch } from '../fixtures/backupDispatches'
import { BACKUP_FILE_CONTENT, type BackupJobSeed, type TestBackupJob } from '../fixtures/backupJobs'
import type { BackupSettingsSeed } from '../fixtures/backupSettings'
import type { TestCustomer } from '../fixtures/customers'
import type { CustomerApprovalSettingsSeed } from '../fixtures/customerApprovalSettings'
import type { RecordRetentionSettingsSeed } from '../fixtures/recordRetention'
import type { EmailSettingPatch, EmailSettingRow, QueuedEmailSeed, SentEmailSeed } from '../fixtures/emailMessages'
import type { TestUser } from '../fixtures/users'

type OrderInsert = Database['public']['Tables']['orders']['Insert']
type ProductInsert = Database['public']['Tables']['products']['Insert']
type Department = Database['public']['Enums']['department']
type OrderStatus = Database['public']['Enums']['order_status']
type DeliveryType = Database['public']['Enums']['delivery_type']
type PaymentMethod = Database['public']['Enums']['payment_method']
type ProductStatus = Database['public']['Enums']['product_status']
type HistoryEvent = Database['public']['Enums']['history_event']

/** One run of the record erasure, as `fn_erase_expired_records` records and returns it. */
export type RecordErasureRun = Database['public']['Tables']['record_erasure_runs']['Row']

/** How many records of each kind a run erased, as a seeded run records them. */
export type ErasureRunCounts = Pick<
  RecordErasureRun,
  'orders' | 'products' | 'files' | 'customers' | 'stock_bookings' | 'emails' | 'history_entries'
>

/** One row of list_queued_emails: a message still on the queue for an order. */
export type QueuedEmailRow = Database['public']['Functions']['list_queued_emails']['Returns'][number]

const MS_PER_DAY = 86_400_000

/** Where the backup jobs a spec records for a start are put, so the start's removal finds them all. */
function dispatchStoragePrefix(dispatchId: string): string {
  return `e2e/dispatch-${dispatchId}/`
}

/**
 * How many whole days the message was queued to wait: from when it was queued
 * to when it is due. Rounded, as pgmq stamps the two a moment apart.
 */
export function queuedDelayDays(row: QueuedEmailRow): number {
  return Math.round((Date.parse(row.due_at) - Date.parse(row.queued_at)) / MS_PER_DAY)
}

/** One sent record, as much of it as a spec looks at. */
export type SentEmailRow = Pick<Database['public']['Tables']['sent_emails']['Row'], 'id' | 'provider_id' | 'recipient' | 'subject'>

/** A failed record as a spec reads it: which, and why the sender gave it up. */
export type FailedEmailRow = Pick<Database['public']['Tables']['failed_emails']['Row'], 'id' | 'reason'>

/** The order a sent or failed record is about — null for a mail about the system. */
export type EmailRecordOrder = Pick<Database['public']['Tables']['sent_emails']['Row'], 'order_id'>

/** What the provider has reported of a sent mail, as the record holds it. */
export type SentEmailDelivery = Pick<
  Database['public']['Tables']['sent_emails']['Row'],
  'delivered_at' | 'bounced_at' | 'bounce_reason' | 'complained_at'
>

/** What a spec gets to know about the sent record the fixture inserted for it. */
export type TestSentEmail = {
  id: string
  /** The id the provider would have assigned the mail — what a delivery report names it by. */
  providerId: string
  orderId: string
}

/** The columns a fixture chooses for an order it inserts; everything else takes the table's defaults. */
export type OrderSeedRow = {
  status: OrderStatus
  deadline: string
  delivery: DeliveryType | null
  payment_method: PaymentMethod
  /** When a `BILLED` order was billed; null for any other status. */
  billed_at: string | null
}

/** The columns a fixture chooses for a file it links to an order. */
export type FileSeedRow = {
  display_name: string
  path: string
  role: Database['public']['Enums']['file_role']
}

/** The columns a fixture chooses for a stamp model in the catalog; the id is fixed so products can reference it. */
export type StampModelSeedRow = {
  id: string
  name: string
  type: string
  stock: number
}

/** A brand → model → variant chain in the textile catalog; ids are fixed so a garment line can reference the variant. */
export type TextileChainSeed = {
  brand: { id: string; name: string }
  model: { id: string; brand_id: string; name: string }
  variant: { id: string; model_id: string; color: string; size: string; stock: number }
}

/** What a spec gets to know about the file the fixture linked for it. */
export type TestFile = FileSeedRow & { id: string; orderId: string }

/** The parent columns a fixture chooses for a product; everything else takes the table's defaults. */
export type ProductSeedRow = {
  department: Department
  /** The discriminator that selects the child table; guarded against the department by trg_product_type_check. */
  type: string
  status: ProductStatus
  /** Null for a textile batch, whose pieces are counted on its garment lines. */
  quantity: number | null
}

/**
 * The typed child row of a single-child product type, distributed over the
 * child tables so `child` is typed by the `childTable` chosen.
 */
export type ProductChildSeed = {
  [T in ChildTable]: {
    childTable: T
    child: Omit<TablesInsert<T>, 'product_id'>
  }
}[ChildTable]

/** A textile batch's two 1:n children, in place of one typed child row. */
export type TextileBatchSeed = {
  garments: Omit<TablesInsert<'textile_garments'>, 'product_id'>[]
  designs: Omit<TablesInsert<'textile_designs'>, 'product_id'>[]
}

/**
 * What a fixture inserts for one product: the parent columns plus its
 * children — one typed child row, or a textile batch's garment lines and
 * designs. The two arms are told apart by `childTable`.
 */
export type ProductSeed = ProductSeedRow & (ProductChildSeed | TextileBatchSeed)

/** What a spec gets to know about the customer the fixture inserted for it. */
export type TestCustomerRow = TestCustomer & { id: string }

/** What a spec gets to know about the order the fixture created for it. */
export type TestOrder = {
  id: string
  orderNumber: string
  customerId: string
}

/** What a spec gets to know about the product the fixture created for it. */
export type TestProduct = {
  id: string
  productNumber: string
  orderId: string
  department: Department
}

/** One approval round, as the database holds it. */
export type ApprovalRequestRow = Database['public']['Tables']['product_approval_requests']['Row']

/** What a spec gets to know about the approval request the fixture inserted for it. */
export type TestApprovalRequest = {
  id: string
  productId: string
  orderId: string
  round: number
  /** The link's token, whose hash the row stores — what the customer's page is handed. */
  token: string
  /** The file of the round, and where its copy for the customer's page is stored in the bucket. */
  fileId: string
  storagePath: string
}

/** An order's header columns, as much of them as a spec reads back after a refused or an allowed write. */
export type OrderState = Pick<
  Database['public']['Tables']['orders']['Row'],
  'status' | 'customer_id' | 'payment_method' | 'billing_note' | 'is_archived'
>

/** A customer's name and contact as stored, for what a refused write left standing. */
export type CustomerContact = Pick<Database['public']['Tables']['customers']['Row'], 'name' | 'email' | 'phone'>

/** A product's workflow columns, as much of them as a spec reads back after a refused or an allowed write. */
export type ProductState = Pick<
  Database['public']['Tables']['products']['Row'],
  'status' | 'quantity' | 'deadline' | 'assignee_id' | 'is_cancelled'
>

/** One history entry's product, reason and details, for what an event recorded. */
export type HistoryEntryRow = Pick<Database['public']['Tables']['history']['Row'], 'product_id' | 'reason' | 'meta'>

/** One history entry as an action recorded it: whose it is, the action it belongs to and what it recorded. */
export type RecordedEntryRow = Pick<Database['public']['Tables']['history']['Row'], 'user_id' | 'action_id' | 'meta'>

/** One recorded change of a product's specification: its type's own fields as they stood before and after the save. */
export type SpecChange = { before: Record<string, unknown>; after: Record<string, unknown> }

/** A file attached to a product, as much of it as a spec looks at: the file row and the order it belongs to. */
export type AttachedFile = { id: string; orderId: string; displayName: string; path: string }

/** One automatic stock deduction (a STOCK_AUTO_DEDUCTED entry), as much of it as a spec looks at. */
export type StockDeductionRow = { quantity: number | null; note: string | null }

/** One stock entry (STOCK_BOOKED or STOCK_AUTO_DEDUCTED): what it is linked to, whose it is, its action and what it recorded. */
export type StockEntryRow = Pick<
  Database['public']['Tables']['history']['Row'],
  'id' | 'order_id' | 'product_id' | 'user_id' | 'action_id' | 'meta'
>

/** The private bucket the customer's page is served proof copies from. */
const APPROVAL_PROOFS_BUCKET = 'approval-proofs'

const BACKUPS_BUCKET = 'backups'

export function requiredEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `${name} is not set. The e2e runner needs it to provision test data — ` +
        'for a local Supabase, copy it from `supabase status`.',
    )
  }
  return value
}

/**
 * The test runner's own connection to the database: a service-role Supabase
 * client (bypasses RLS, exposes `auth.admin`) with the seeding methods every
 * fixture uses. Never used from inside the app under test.
 *
 * Deliberately dumb: raw rows in, raw rows out. It never replays the app's
 * business rules (history entries, status workflows, refusals) — a fixture
 * that needs an order in some state inserts that state; the tests are what
 * drive the app.
 *
 * One instance per worker (the `database` fixture) and one per runner process
 * (global setup/teardown, where fixtures do not exist).
 */
export class TestDatabase {
  private readonly client: SupabaseClient<Database>

  constructor() {
    this.client = createClient<Database>(
      requiredEnv('VITE_SUPABASE_URL'),
      requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
      { auth: { persistSession: false, autoRefreshToken: false } },
    )
  }

  /**
   * A connection that writes as one of the suite's logins would — the anon
   * key plus that user's session, so RLS and the `authenticated` guards apply.
   * For the rules the database enforces on the app but not on the runner,
   * which the service-role connection above is exempt from.
   */
  async asUser(user: TestUser): Promise<SupabaseClient<Database>> {
    const client = createClient<Database>(
      requiredEnv('VITE_SUPABASE_URL'),
      requiredEnv('VITE_SUPABASE_ANON_KEY'),
      { auth: { persistSession: false, autoRefreshToken: false } },
    )
    const { error } = await client.auth.signInWithPassword({ email: user.email, password: user.password })
    if (error) throw error
    return client
  }

  // ── Users ────────────────────────────────────────────────────────────────

  private async findUserId(email: string): Promise<string | null> {
    const { data, error } = await this.client.from('users').select('id').eq('email', email).maybeSingle()
    if (error) throw error
    return data?.id ?? null
  }

  /**
   * Creates the login unless a previous (crashed) run left it behind. The role
   * goes in via app_metadata: the on_auth_user_role_updated trigger copies it
   * into public.users, so no update from here — which the role-guard trigger
   * would refuse — is needed. The language is written either way: an account
   * starts in German.
   */
  async ensureUser(user: TestUser): Promise<void> {
    if (!(await this.findUserId(user.email))) await this.createUser(user)
    await this.setLanguage(user, user.language)
  }

  private async createUser(user: TestUser): Promise<void> {
    const { error } = await this.client.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: { name: user.name },
      app_metadata: { role: user.role },
    })
    if (error) throw error
  }

  /** Deletes the auth user; public.users follows by cascade. */
  async removeUser(user: TestUser): Promise<void> {
    const id = await this.findUserId(user.email)
    if (!id) return
    const { error } = await this.client.auth.admin.deleteUser(id)
    if (error) throw error
  }

  /** The id of one of the suite's logins (created by global setup). */
  async userId(user: TestUser): Promise<string> {
    const id = await this.findUserId(user.email)
    if (!id) throw new Error(`Test user ${user.email} does not exist — did global setup run?`)
    return id
  }

  /** Marks or unmarks the login as a developer account (hidden from the assignee pickers). Returns the user's id. */
  async setDeveloper(user: TestUser, isDeveloper: boolean): Promise<string> {
    const userId = await this.userId(user)
    const { error } = await this.client.from('users').update({ is_developer: isDeveloper }).eq('id', userId)
    if (error) throw error
    return userId
  }

  /** Sets the language the app shows itself in for the login. */
  async setLanguage(user: TestUser, language: AppLanguage): Promise<void> {
    const { error } = await this.client.from('users').update({ language }).eq('email', user.email)
    if (error) throw error
  }

  /** Whether the login's row in `users` is still there. */
  async userExists(user: TestUser): Promise<boolean> {
    return (await this.findUserId(user.email)) !== null
  }

  /**
   * Deletes the login's row in `users` alone, as the cascade from deleting the
   * account would. The database's answer is returned, not thrown, since
   * refusing is a case.
   */
  async deleteUserRow(user: TestUser): Promise<{ error: { code: string } | null }> {
    const { error } = await this.client.from('users').delete().eq('email', user.email)
    return { error }
  }

  // ── Customer approval settings ───────────────────────────────────────────

  /** Writes the customer approval's settings onto the one row, replacing whatever it held. */
  async updateCustomerApprovalSettings(seed: CustomerApprovalSettingsSeed): Promise<void> {
    const { error } = await this.client.from('customer_approval_settings').update(seed).eq('id', true)
    if (error) throw error
  }

  // ── Record retention settings ────────────────────────────────────────────

  /** Writes the record retention setting onto the one row, replacing whatever it held. */
  async updateRecordRetentionSettings(seed: RecordRetentionSettingsSeed): Promise<void> {
    const { error } = await this.client.from('record_retention_settings').update(seed).eq('id', true)
    if (error) throw error
  }

  /** The record retention period as stored. */
  async recordRetentionYears(): Promise<number> {
    const { data, error } = await this.client.from('record_retention_settings').select('retention_years').single()
    if (error) throw error
    return data.retention_years
  }

  // ── Backup settings ──────────────────────────────────────────────────────

  /** Writes the backup runtime's settings onto the one row, replacing whatever it held. */
  async updateBackupSettings(seed: BackupSettingsSeed): Promise<void> {
    const { error } = await this.client.from('backup_settings').update(seed).eq('id', true)
    if (error) throw error
  }

  // ── Backup jobs ──────────────────────────────────────────────────────────

  /**
   * Inserts one backup job as the seed describes it: waiting, or taken with
   * the seed's claim, or delivered — and then perhaps deleted from the shop
   * folder, or announced for that. Its storage path is its own, so parallel
   * workers never collide on the unique path. Returns the row as stored.
   */
  async createBackupJob(seed: BackupJobSeed): Promise<TestBackupJob> {
    const now = Date.now()
    const claim = seed.claim
    const { data, error } = await this.client
      .from('backup_jobs')
      .insert({
        created_at: seed.createdAt ?? new Date(now - seed.createdDaysAgo * 86_400_000).toISOString(),
        period: seed.period,
        storage_path: `e2e/${crypto.randomUUID()}.dump.age`,
        size_bytes: seed.sizeBytes,
        sha256: seed.sha256,
        state: seed.delivered ? 'DELIVERED' : claim && !seed.failures ? 'TAKEN' : 'WAITING',
        claimed_by_session: claim?.session ?? null,
        claimed_by_machine: claim?.machine ?? null,
        claimed_at: claim ? new Date(now).toISOString() : null,
        lease_until: claim ? new Date(now + claim.leaseEndsInMinutes * 60_000).toISOString() : null,
        attempts: seed.failures?.attempts ?? 0,
        last_error: seed.failures?.lastError ?? null,
        delivered_at: seed.delivered ? new Date(now - seed.deliveredDaysAgo * 86_400_000).toISOString() : null,
        delivered_by_machine: seed.delivered ? (claim?.machine ?? null) : null,
        delivered_sha256: seed.delivered ? seed.sha256 : null,
        purged_at: seed.purged ? new Date(now).toISOString() : null,
        removed_at: seed.removal ? new Date(now - seed.removal.daysAgo * 86_400_000).toISOString() : null,
        removed_by_machine: seed.removal?.machine ?? null,
        removal_announced_at:
          seed.removalAnnouncedMinutesAgo === null ? null : new Date(now - seed.removalAnnouncedMinutesAgo * 60_000).toISOString(),
      })
      .select('*')
      .single()
    if (error) throw error

    if (seed.stored) {
      const { error: uploadError } = await this.client.storage
        .from(BACKUPS_BUCKET)
        .upload(data.storage_path, BACKUP_FILE_CONTENT, { contentType: 'application/octet-stream' })
      if (uploadError) throw uploadError
    }
    // The insert called the roll and stamped announced_at; an older call is written over it.
    if (seed.announcedMinutesAgo === 0) return data
    const { data: backdated, error: backdateError } = await this.client
      .from('backup_jobs')
      .update({ announced_at: new Date(now - seed.announcedMinutesAgo * 60_000).toISOString() })
      .eq('id', data.id)
      .select('*')
      .single()
    if (backdateError) throw backdateError
    return backdated
  }

  /** Reads one backup job back as stored. */
  async backupJob(jobId: string): Promise<TestBackupJob> {
    const { data, error } = await this.client.from('backup_jobs').select('*').eq('id', jobId).single()
    if (error) throw error
    return data
  }

  /** Removes a seeded backup job and any object left at its path. Only the runner may: the app never deletes one. */
  async removeBackupJob(job: TestBackupJob): Promise<void> {
    const { error: storageError } = await this.client.storage.from(BACKUPS_BUCKET).remove([job.storage_path])
    if (storageError) throw storageError
    const { error } = await this.client.from('backup_jobs').delete().eq('id', job.id)
    if (error) throw error
  }

  /** Whether an object is in the backups bucket at that path. */
  async backupFileStored(storagePath: string): Promise<boolean> {
    const folder = storagePath.slice(0, storagePath.lastIndexOf('/'))
    const name = storagePath.slice(storagePath.lastIndexOf('/') + 1)
    const { data, error } = await this.client.storage.from(BACKUPS_BUCKET).list(folder, { search: name })
    if (error) throw error
    return data.some(object => object.name === name)
  }

  /** The ids of the backup jobs the retention rule lists as due to leave the shop folder (`list_backups_due_for_removal`), judged now. */
  async backupJobsDueForRemoval(): Promise<string[]> {
    const { data, error } = await this.client.rpc('list_backups_due_for_removal')
    if (error) throw error
    return data.map(job => job.id)
  }

  /** Runs the five-minute backup upkeep once, as its cron job does. */
  async runBackupUpkeep(): Promise<void> {
    const { error } = await this.client.rpc('fn_backup_upkeep')
    if (error) throw error
  }

  /** Who each overdue-backup mail of that template the upkeep queued is for (`SHOP` | `DEVELOPER`), as its record holds it. */
  async backupAlertRecipients(template: string): Promise<string[]> {
    const { data, error } = await this.client.from('backup_alerts').select('recipient').eq('template', template)
    if (error) throw error
    return data.map(row => row.recipient)
  }

  /**
   * Removes every overdue-backup mail the upkeep queued: takes each message
   * off the queue, removes its sent or failed record — a record with no
   * order, which nothing else removes — and deletes the alert's own record,
   * so the next run may queue the mail again the same day.
   */
  async removeBackupAlerts(): Promise<void> {
    const { data, error } = await this.client.from('backup_alerts').select('id, queue_msg_id')
    if (error) throw error
    await Promise.all(data.map(row => this.archiveEmail(row.queue_msg_id)))
    await Promise.all(data.map(row => this.removeEmailRecords(row.queue_msg_id)))
    const { error: deleteError } = await this.client.from('backup_alerts').delete().in('id', data.map(row => row.id))
    if (deleteError) throw deleteError
  }

  /** Runs the daily backup start once, as its cron job does; returns what it decided. */
  async startDueBackup(): Promise<string> {
    const { data, error } = await this.client.rpc('fn_start_due_backup')
    if (error) throw error
    return data
  }

  // ── Backup starts ────────────────────────────────────────────────────────

  /**
   * Inserts one start of the backup workflow as the seed describes it, linked
   * onto `jobId` when its run recorded a backup. Returns the row as stored.
   */
  async createBackupDispatch(seed: BackupDispatchSeed, jobId: string | null): Promise<TestBackupDispatch> {
    const { data, error } = await this.client
      .from('backup_dispatches')
      .insert({
        requested_at: new Date(Date.now() - seed.requestedMinutesAgo * 60_000).toISOString(),
        job_id: jobId,
        failed_at: seed.failure ? new Date().toISOString() : null,
        error: seed.failure,
      })
      .select('*')
      .single()
    if (error) throw error
    return data
  }

  /** Reads one start back as stored. */
  async backupDispatch(dispatchId: string): Promise<TestBackupDispatch> {
    const { data, error } = await this.client.from('backup_dispatches').select('*').eq('id', dispatchId).single()
    if (error) throw error
    return data
  }

  /**
   * Records a backup as the run of that start records it (`record_backup_job`,
   * service role). Its storage path lies under the start's own prefix, so the
   * start's removal finds every job recorded for it. Returns the job.
   */
  async recordBackupJob(dispatchId: string, backup: RecordedBackupSeed): Promise<TestBackupJob> {
    const { data, error } = await this.client.rpc('record_backup_job', {
      period: backup.period,
      storage_path: `${dispatchStoragePrefix(dispatchId)}${crypto.randomUUID()}.dump.age`,
      size_bytes: backup.sizeBytes,
      sha256: backup.sha256,
      dispatch_id: dispatchId,
    })
    if (error) throw error
    return data
  }

  /** Reports the run of that start as failed, as the workflow's last step does; the database's answer is returned, not thrown, since refusing is a case. */
  async reportBackupDispatchFailed(dispatchId: string, reason: string): Promise<{ error: unknown }> {
    const { error } = await this.client.rpc('report_backup_dispatch_failed', { dispatch_id: dispatchId, reason })
    return { error }
  }

  /** Removes a seeded start and every backup job a spec recorded for it. Only the runner may: the app never deletes one. */
  async removeBackupDispatch(dispatch: TestBackupDispatch): Promise<void> {
    const { error } = await this.client.from('backup_dispatches').delete().eq('id', dispatch.id)
    if (error) throw error
    const { data: recorded, error: listError } = await this.client
      .from('backup_jobs')
      .select('*')
      .like('storage_path', `${dispatchStoragePrefix(dispatch.id)}%`)
    if (listError) throw listError
    await Promise.all(recorded.map(job => this.removeBackupJob(job)))
  }

  // ── Department defaults ──────────────────────────────────────────────────

  /** Puts the user into the department's slot for that stage, replacing whoever held it. Returns the user's id. */
  async setDepartmentDefault(department: Department, status: DefaultAssigneeStatus, user: TestUser): Promise<string> {
    const userId = await this.userId(user)
    const { error } = await this.client
      .from('department_default_assignees')
      .upsert({ department, status, user_id: userId }, { onConflict: 'department,status' })
    if (error) throw error
    return userId
  }

  /** Empties the slot; nothing happens when it already is. */
  async removeDepartmentDefault(department: Department, status: DefaultAssigneeStatus): Promise<void> {
    const { error } = await this.client
      .from('department_default_assignees')
      .delete()
      .eq('department', department)
      .eq('status', status)
    if (error) throw error
  }

  // ── Customers ────────────────────────────────────────────────────────────

  async createCustomer(customer: TestCustomer): Promise<TestCustomerRow> {
    const { data, error } = await this.client
      .from('customers')
      .insert({
        name: customer.name,
        email: customer.email,
        phone: customer.phone ?? null,
        street: customer.street ?? null,
        house_number: customer.houseNumber ?? null,
        postal_code: customer.postalCode ?? null,
        city: customer.city ?? null,
      })
      .select('id')
      .single()
    if (error) throw error
    return { ...customer, id: data.id }
  }

  /** When a mail to the customer's current address last bounced; null while none has. */
  async customerEmailBouncedAt(customerId: string): Promise<string | null> {
    const { data, error } = await this.client.from('customers').select('email_bounced_at').eq('id', customerId).single()
    if (error) throw error
    return data.email_bounced_at
  }

  /** Changes the customer's email address, as saving the customer dialog with another one would. */
  async updateCustomerEmail(customerId: string, email: string): Promise<void> {
    const { error } = await this.client.from('customers').update({ email }).eq('id', customerId)
    if (error) throw error
  }

  /** Changes the customer's phone number, as saving the customer dialog with another one would. */
  async updateCustomerPhone(customerId: string, phone: string): Promise<void> {
    const { error } = await this.client.from('customers').update({ phone }).eq('id', customerId)
    if (error) throw error
  }

  /** Stamps a bounce onto the customer's current address, as the email webhook does when a mail to it bounces. */
  async stampCustomerEmailBounced(customerId: string): Promise<void> {
    const { error } = await this.client
      .from('customers')
      .update({ email_bounced_at: new Date().toISOString() })
      .eq('id', customerId)
    if (error) throw error
  }

  /** Deletes the customer with every order it has (see `removeCustomers`). */
  async removeCustomer(customerId: string): Promise<void> {
    await this.removeCustomers([customerId])
  }

  /**
   * Removes every customer saved under this email, with their orders — the one
   * a test just created through the app, or a leftover of an aborted run.
   */
  async removeCustomersByEmail(email: string): Promise<void> {
    const { data, error } = await this.client.from('customers').select('id').eq('email', email)
    if (error) throw error
    await this.removeCustomers(data.map(row => row.id))
  }

  /**
   * Orders reference their customer without a cascade, so their orders go
   * first — each with its history, as `removeOrder` does; products and files
   * follow by cascade — then the customers' own entries (created, updated;
   * linked to the customer, which they restrict), then the customers.
   */
  private async removeCustomers(ids: string[]): Promise<void> {
    if (ids.length === 0) return
    const { data: orders, error: ordersError } = await this.client.from('orders').select('id').in('customer_id', ids)
    if (ordersError) throw ordersError
    if (orders.length > 0) {
      const { error: historyError } = await this.client
        .from('history')
        .delete()
        .in('order_id', orders.map(order => order.id))
      if (historyError) throw historyError
    }
    const { error: orderError } = await this.client.from('orders').delete().in('customer_id', ids)
    if (orderError) throw orderError
    const { error: customerHistoryError } = await this.client.from('history').delete().in('customer_id', ids)
    if (customerHistoryError) throw customerHistoryError
    const { error: customerError } = await this.client.from('customers').delete().in('id', ids)
    if (customerError) throw customerError
  }

  // ── Orders ───────────────────────────────────────────────────────────────

  /**
   * Inserts an order for an existing customer in the given state. `order_number`
   * is assigned by the trg_order_number trigger, so it is left out of the payload
   * (as the app's NewOrderDialog does); `created_by` stays null under the service role.
   *
   * `billed_at` is written in a second step: trg_order_billed_at stamps the
   * moment of the insert on an order created billed, and lets the service
   * role date it back only once it is billed.
   */
  async createOrder(customerId: string, seed: OrderSeedRow): Promise<TestOrder> {
    const { billed_at, ...columns } = seed
    const payload = { customer_id: customerId, ...columns } as OrderInsert
    const { data, error } = await this.client.from('orders').insert(payload).select('id, order_number').single()
    if (error) throw error
    if (billed_at !== null) {
      const { error: billedError } = await this.client.from('orders').update({ billed_at }).eq('id', data.id)
      if (billedError) throw billedError
    }
    return { id: data.id, orderNumber: data.order_number, customerId }
  }

  /** Sets the order's deadline behind the app's back, as another user saving the settings row would. */
  async updateOrderDeadline(orderId: string, deadline: string): Promise<void> {
    const { error } = await this.client.from('orders').update({ deadline }).eq('id', orderId)
    if (error) throw error
  }

  /** Moves the order to a status behind the app's back, as another user's lifecycle step would. */
  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
    const { error } = await this.client.from('orders').update({ status }).eq('id', orderId)
    if (error) throw error
  }

  /** Deletes the order with its history; products and files follow by cascade. The customer stays. */
  async removeOrder(orderId: string): Promise<void> {
    // The order's approval rounds go first. Deleting the order cascades to its
    // files and, through its products, to the rounds' file links — but the
    // link's FK onto files has no cascade, and Postgres checks it as soon as
    // the files cascade runs, before the longer branch has removed the link.
    const { data: products, error: productsError } = await this.client.from('products').select('id').eq('order_id', orderId)
    if (productsError) throw productsError
    if (products.length > 0) {
      const { error: requestsError } = await this.client
        .from('product_approval_requests')
        .delete()
        .in('product_id', products.map(product => product.id))
      if (requestsError) throw requestsError
    }

    // History no longer goes with its order (the FK restricts), so the
    // order's entries go before it — the runner's connection is exempt from
    // the guard that keeps them for the app.
    // A save the app still had in flight when the test ended can write its
    // entry between the two deletes; the order's delete is then refused
    // (23503), and the pair is run again.
    const FOREIGN_KEY_VIOLATION = '23503'
    const attempts = 3
    for (let attempt = 1; ; attempt++) {
      const { error: historyError } = await this.client.from('history').delete().eq('order_id', orderId)
      if (historyError) throw historyError

      const { error } = await this.client.from('orders').delete().eq('id', orderId)
      if (!error) return
      if (error.code !== FOREIGN_KEY_VIOLATION || attempt === attempts) throw error
    }
  }

  // ── Files ────────────────────────────────────────────────────────────────

  /** Links a file to an order (a row only — nothing is stored on disk). Removed with the order by cascade. */
  async createFile(orderId: string, seed: FileSeedRow): Promise<TestFile> {
    const { data, error } = await this.client
      .from('files')
      .insert({ order_id: orderId, ...seed })
      .select('id')
      .single()
    if (error) throw error
    return { ...seed, id: data.id, orderId }
  }

  /** Attaches an order's file to one of its products (`product_files`), as picking it in the product's form does. Removed with the order. */
  async attachFileToProduct(productId: string, fileId: string): Promise<void> {
    const { error } = await this.client.from('product_files').insert({ product_id: productId, file_id: fileId })
    if (error) throw error
  }

  // ── Catalog ──────────────────────────────────────────────────────────────

  /** Inserts the stamp model, or resets it to the seed (stock included) if it is already there. */
  async upsertStampModel(seed: StampModelSeedRow): Promise<void> {
    const { error } = await this.client.from('stamp_models').upsert(seed)
    if (error) throw error
  }

  /**
   * Deletes the stamp model with the stock entries written about it (a
   * release or a booking writes those, and they block the delete); products
   * that referenced it lose the reference (set null).
   */
  async removeStampModel(id: string): Promise<void> {
    const { error: historyError } = await this.client.from('history').delete().eq('stamp_model_id', id)
    if (historyError) throw historyError
    const { error } = await this.client.from('stamp_models').delete().eq('id', id)
    if (error) throw error
  }

  /** Inserts the brand, model and variant, or resets them to the seed (stock included) if already there. */
  async upsertTextileChain(seed: TextileChainSeed): Promise<void> {
    const { error: brandError } = await this.client.from('textile_brands').upsert(seed.brand)
    if (brandError) throw brandError
    const { error: modelError } = await this.client.from('textile_models').upsert(seed.model)
    if (modelError) throw modelError
    const { error: variantError } = await this.client.from('textile_variants').upsert(seed.variant)
    if (variantError) throw variantError
  }

  /** Deletes the chain leaf first, with the stock entries written about the variant; garment lines that referenced it lose the reference. */
  async removeTextileChain(seed: TextileChainSeed): Promise<void> {
    const { error: historyError } = await this.client.from('history').delete().eq('textile_variant_id', seed.variant.id)
    if (historyError) throw historyError
    const { error: variantError } = await this.client.from('textile_variants').delete().eq('id', seed.variant.id)
    if (variantError) throw variantError
    const { error: modelError } = await this.client.from('textile_models').delete().eq('id', seed.model.id)
    if (modelError) throw modelError
    const { error: brandError } = await this.client.from('textile_brands').delete().eq('id', seed.brand.id)
    if (brandError) throw brandError
  }

  // ── Products ─────────────────────────────────────────────────────────────

  /**
   * Inserts one product for an order the same way the app does: the parent row
   * in `products`, then the children keyed by the parent's id — one typed
   * child row, or a textile batch's garment lines and designs.
   * `product_number` is assigned by the trg_product_number trigger, so it is
   * left out of the payload. Removed with its order (cascade) — no separate
   * cleanup.
   */
  async createProduct(orderId: string, seed: ProductSeed): Promise<TestProduct> {
    const payload = {
      order_id: orderId,
      department: seed.department,
      type: seed.type,
      status: seed.status,
      quantity: seed.quantity,
    } as ProductInsert
    const { data, error } = await this.client
      .from('products')
      .insert(payload)
      .select('id, product_number')
      .single()
    if (error) throw error

    if ('childTable' in seed) {
      const { error: childError } = await this.client
        .from(seed.childTable)
        .insert({ product_id: data.id, ...seed.child })
      if (childError) throw childError
    } else {
      if (seed.garments.length > 0) {
        const { error: garmentError } = await this.client
          .from('textile_garments')
          .insert(seed.garments.map(garment => ({ product_id: data.id, ...garment })))
        if (garmentError) throw garmentError
      }
      if (seed.designs.length > 0) {
        const { error: designError } = await this.client
          .from('textile_designs')
          .insert(seed.designs.map(design => ({ product_id: data.id, ...design })))
        if (designError) throw designError
      }
    }

    return { id: data.id, productNumber: data.product_number, orderId, department: seed.department }
  }

  /**
   * The product's typed child row as stored, from the table its type selects;
   * null while it has none (or the id is not a product's).
   */
  async productChild(childTable: ChildTable, productId: string | null): Promise<Record<string, unknown> | null> {
    if (!productId) return null
    // Every child table is keyed by product_id; the cast only settles which one the client is typed for.
    const { data, error } = await this.client
      .from(childTable as 'other_products')
      .select('*')
      .eq('product_id', productId)
      .maybeSingle()
    if (error) throw error
    return data
  }

  /** A textile batch's garment lines and designs as stored. */
  async textileBatch(productId: string | null): Promise<{ garments: Record<string, unknown>[]; designs: Record<string, unknown>[] }> {
    if (!productId) return { garments: [], designs: [] }
    const { data: garments, error: garmentError } = await this.client
      .from('textile_garments')
      .select('*')
      .eq('product_id', productId)
      .order('sort_order')
    if (garmentError) throw garmentError
    const { data: designs, error: designError } = await this.client.from('textile_designs').select('*').eq('product_id', productId)
    if (designError) throw designError
    return { garments, designs }
  }

  /** The product's workflow columns as stored. */
  async productState(productId: string): Promise<ProductState> {
    const { data, error } = await this.client
      .from('products')
      .select('status, quantity, deadline, assignee_id, is_cancelled')
      .eq('id', productId)
      .single()
    if (error) throw error
    return data
  }

  /** Moves the product to a status behind the app's back, as another user's step or the database's own would. */
  async updateProductStatus(productId: string, status: ProductStatus): Promise<void> {
    const { error } = await this.client.from('products').update({ status }).eq('id', productId)
    if (error) throw error
  }

  /** Gives the product a deadline of its own behind the app's back, as another user saving its settings would. */
  async updateProductDeadline(productId: string, deadline: string): Promise<void> {
    const { error } = await this.client.from('products').update({ deadline }).eq('id', productId)
    if (error) throw error
  }

  /** Hands the product to the login, as picking them in the assignee picker would. Returns the user's id. */
  async assignProduct(productId: string, user: TestUser): Promise<string> {
    const userId = await this.userId(user)
    const { error } = await this.client.from('products').update({ assignee_id: userId }).eq('id', productId)
    if (error) throw error
    return userId
  }

  // ── Customer approval ────────────────────────────────────────────────────

  /**
   * Inserts one approval round for the product over the file, as the request
   * RPC would have left it: the request row with the hash of a fresh token,
   * the file row with the copy's path, and — for a pending round — the product
   * in awaiting approval. The raw token is returned, as the request mail would
   * have carried it. Nothing is queued and nothing is stored in the bucket.
   * Removed with the order by cascade.
   */
  async createApprovalRequest(
    product: TestProduct,
    file: TestFile,
    seed: ApprovalRequestSeed,
    requestedBy: TestUser,
  ): Promise<TestApprovalRequest> {
    const id = crypto.randomUUID()
    const { data: previous, error: roundError } = await this.client
      .from('product_approval_requests')
      .select('round')
      .eq('product_id', product.id)
      .order('round', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (roundError) throw roundError
    const round = (previous?.round ?? 0) + 1
    const token = randomBytes(32).toString('hex')
    const storagePath = `${product.orderId}/${id}/${file.id}-${file.display_name}`

    const { error } = await this.client.from('product_approval_requests').insert({
      id,
      product_id: product.id,
      round,
      message: seed.message,
      token_hash: createHash('sha256').update(token, 'utf8').digest('hex'),
      status: seed.status,
      mailed: seed.mailed,
      note: seed.note,
      expires_at: addDays(new Date(), seed.validForDays).toISOString(),
      requested_by: await this.userId(requestedBy),
    })
    if (error) throw error

    const { error: fileError } = await this.client.from('product_approval_request_files').insert({
      request_id: id,
      file_id: file.id,
      storage_path: storagePath,
    })
    if (fileError) throw fileError

    if (seed.status === 'PENDING') {
      const { error: statusError } = await this.client
        .from('products')
        .update({ status: 'AWAITING_APPROVAL' })
        .eq('id', product.id)
      if (statusError) throw statusError
    }

    return { id, productId: product.id, orderId: product.orderId, round, token, fileId: file.id, storagePath }
  }

  /** Stores a proof's copy in the approval-proofs bucket, as the app uploads it before asking. Overwrites a copy left behind. */
  async storeApprovalProof(storagePath: string, content: string): Promise<void> {
    const { error } = await this.client.storage
      .from(APPROVAL_PROOFS_BUCKET)
      .upload(storagePath, content, { upsert: true, contentType: 'application/pdf' })
    if (error) throw error
  }

  /** Removes proof copies from the bucket — they do not go with the order's cascade. */
  async removeApprovalProofs(storagePaths: string[]): Promise<void> {
    const { error } = await this.client.storage.from(APPROVAL_PROOFS_BUCKET).remove(storagePaths)
    if (error) throw error
  }

  /**
   * Removes every proof copy stored for the order — what the app uploaded when
   * a test asked for an approval. Copies sit at `<order>/<request>/<file>`, so
   * the order's folder is listed one request folder at a time.
   */
  async removeApprovalProofsOfOrder(orderId: string): Promise<void> {
    const bucket = this.client.storage.from(APPROVAL_PROOFS_BUCKET)
    const { data: requestFolders, error } = await bucket.list(orderId)
    if (error) throw error
    const paths: string[] = []
    for (const folder of requestFolders) {
      const { data: copies, error: listError } = await bucket.list(`${orderId}/${folder.name}`)
      if (listError) throw listError
      paths.push(...copies.map(copy => `${orderId}/${folder.name}/${copy.name}`))
    }
    if (paths.length > 0) await this.removeApprovalProofs(paths)
  }

  /** The request's decision as stored: its status and the note that came with it. */
  async approvalRequestDecision(requestId: string): Promise<Pick<ApprovalRequestRow, 'status' | 'note'>> {
    const { data, error } = await this.client
      .from('product_approval_requests')
      .select('status, note')
      .eq('id', requestId)
      .single()
    if (error) throw error
    return data
  }

  /** The product's approval rounds, newest first. */
  async approvalRequests(productId: string): Promise<ApprovalRequestRow[]> {
    const { data, error } = await this.client
      .from('product_approval_requests')
      .select('*')
      .eq('product_id', productId)
      .order('round', { ascending: false })
    if (error) throw error
    return data
  }

  /** The files of one approval round. */
  async approvalRequestFileIds(requestId: string): Promise<string[]> {
    const { data, error } = await this.client
      .from('product_approval_request_files')
      .select('file_id')
      .eq('request_id', requestId)
    if (error) throw error
    return data.map(row => row.file_id)
  }

  /**
   * One run of the daily expiry, as the cron job makes it: every pending
   * request past its expiry — anyone's, not only the test's — is closed as
   * expired. Seeded requests are valid for days unless a test made its own
   * overdue, so a run touches nothing another test is waiting on.
   */
  async expireApprovalRequests(): Promise<void> {
    const { error } = await this.client.rpc('fn_expire_approval_requests')
    if (error) throw error
  }

  /**
   * One run of the daily proof purge, as the cron job makes it: every copy of
   * a closed round on an order billed longer ago than the retention — anyone's,
   * not only the test's — is stamped purged and deleted from the bucket. The
   * deletes go out after the run commits and are not waited for. Only seeds
   * meant for the purge are billed, so a run touches no other test's copies.
   */
  async purgeApprovalFiles(): Promise<void> {
    const { error } = await this.client.rpc('fn_purge_approval_files')
    if (error) throw error
  }

  /** When the purge removed the copy of the round's file; null while it is held. */
  async approvalRequestFilePurgedAt(requestId: string, fileId: string): Promise<string | null> {
    const { data, error } = await this.client
      .from('product_approval_request_files')
      .select('purged_at')
      .eq('request_id', requestId)
      .eq('file_id', fileId)
      .single()
    if (error) throw error
    return data.purged_at
  }

  /** Whether a proof copy is in the approval-proofs bucket at that path. */
  async approvalProofStored(storagePath: string): Promise<boolean> {
    const folder = storagePath.slice(0, storagePath.lastIndexOf('/'))
    const name = storagePath.slice(storagePath.lastIndexOf('/') + 1)
    const { data, error } = await this.client.storage.from(APPROVAL_PROOFS_BUCKET).list(folder, { search: name })
    if (error) throw error
    return data.some(object => object.name === name)
  }

  /** The request a link's token belongs to, looked up as the customer's page does — by the token's hash. */
  async approvalRequestIdByTokenHash(tokenHash: string): Promise<string | null> {
    const { data, error } = await this.client
      .from('product_approval_requests')
      .select('id')
      .eq('token_hash', tokenHash)
      .maybeSingle()
    if (error) throw error
    return data?.id ?? null
  }

  // ── Stock ────────────────────────────────────────────────────────────────

  /** The stamp model's stock as stored. */
  async stampModelStock(modelId: string): Promise<number> {
    const { data, error } = await this.client.from('stamp_models').select('stock').eq('id', modelId).single()
    if (error) throw error
    return data.stock
  }

  /** The automatic deductions recorded against the stamp model: its STOCK_AUTO_DEDUCTED entries. */
  async stampStockDeductions(modelId: string): Promise<StockDeductionRow[]> {
    const { data, error } = await this.client
      .from('history')
      .select('meta')
      .eq('stamp_model_id', modelId)
      .eq('event_type', 'STOCK_AUTO_DEDUCTED')
    if (error) throw error
    return data.map(({ meta }) => {
      const fields = meta !== null && typeof meta === 'object' && !Array.isArray(meta) ? meta : {}
      return {
        quantity: typeof fields.quantity === 'number' ? fields.quantity : null,
        note: typeof fields.note === 'string' ? fields.note : null,
      }
    })
  }

  /** The stamp model's stock entries of that event, in full: links, user, action and what each recorded. */
  async stampStockEntries(modelId: string, eventType: HistoryEvent): Promise<StockEntryRow[]> {
    const { data, error } = await this.client
      .from('history')
      .select('id, order_id, product_id, user_id, action_id, meta')
      .eq('stamp_model_id', modelId)
      .eq('event_type', eventType)
    if (error) throw error
    return data
  }

  /** Deletes the textile brand, if it is there. */
  async removeTextileBrand(id: string): Promise<void> {
    const { error } = await this.client.from('textile_brands').delete().eq('id', id)
    if (error) throw error
  }

  // ── Emails ───────────────────────────────────────────────────────────────

  /**
   * Queues a message through queue_email, as a trigger would for the order —
   * or, with no order, as a scheduled job queues a mail about the system.
   * Returns the queue message id.
   */
  async queueEmail(orderId: string | null, seed: QueuedEmailSeed): Promise<number> {
    const msgId = await this.tryQueueEmail(orderId, seed)
    if (msgId === null) throw new Error(`queue_email queued nothing for ${seed.template} — is the template disabled?`)
    return msgId
  }

  /** The same call, returning null where queue_email queued nothing (the template is switched off). */
  async tryQueueEmail(orderId: string | null, seed: QueuedEmailSeed): Promise<number | null> {
    const { data, error } = await this.client.rpc('queue_email', {
      template: seed.template,
      // The generated type wants the uuid or nothing; `null` is what queue_email reads as "no order".
      order_id: orderId as string,
      product_id: undefined,
      // A seed's context is plain JSON data; the generated type wants it spelled as Json.
      context: seed.context as Json,
      // Left out when null, so queue_email takes the template's delay from Settings.
      delay_seconds: seed.delaySeconds ?? undefined,
    })
    if (error) throw error
    return data
  }

  /** The messages still on the queue for the order — waiting, or claimed and due to come back. */
  async queuedEmails(orderId: string): Promise<QueuedEmailRow[]> {
    const { data, error } = await this.client.rpc('list_queued_emails', { order_id: orderId })
    if (error) throw error
    return data
  }

  /** Makes the message due now, in place of waiting out its delay or its visibility timeout. */
  async makeEmailDue(msgId: number): Promise<void> {
    const { error } = await this.client.rpc('reschedule_email', { msg_id: msgId, delay_seconds: 0 })
    if (error) throw error
  }

  /** Makes every message still on the queue for the order due now — a repeat the sender queued, for one. */
  async makeQueuedEmailsDue(orderId: string): Promise<void> {
    const queued = await this.queuedEmails(orderId)
    await Promise.all(queued.map(row => this.makeEmailDue(row.msg_id)))
  }

  /** Takes the message off the queue whether or not it was sent; nothing happens when it is gone already. */
  async archiveEmail(msgId: number): Promise<void> {
    const { error } = await this.client.rpc('archive_email', { msg_id: msgId })
    if (error) throw error
  }

  /** Takes every message still on the queue for the order off it — the one a test queued and any repeat the sender added. */
  async archiveQueuedEmails(orderId: string): Promise<void> {
    const queued = await this.queuedEmails(orderId)
    await Promise.all(queued.map(row => this.archiveEmail(row.msg_id)))
  }

  /** The template's row in Settings → Emails, as stored; fails when the template has none. */
  async emailSetting(template: string): Promise<EmailSettingRow> {
    const { data, error } = await this.client.from('email_settings').select('*').eq('template', template).single()
    if (error) throw error
    return data
  }

  /** Changes switches or wording on the template's row. */
  async updateEmailSetting(template: string, patch: EmailSettingPatch): Promise<void> {
    const { error } = await this.client.from('email_settings').update(patch).eq('template', template)
    if (error) throw error
  }

  /** Writes a row read earlier back as it was. */
  async restoreEmailSetting(row: EmailSettingRow): Promise<void> {
    const { error } = await this.client.from('email_settings').upsert(row)
    if (error) throw error
  }

  /**
   * Inserts a sent record for the order as the sender writes one after the
   * provider accepted the mail — with a fresh provider id in place of the
   * provider's, and a queue message id below zero, outside pgmq's range, so it
   * cannot collide with a message the sender records. Removed with the order
   * by cascade.
   */
  async createSentEmail(orderId: string, seed: SentEmailSeed): Promise<TestSentEmail> {
    const providerId = crypto.randomUUID()
    const { data, error } = await this.client
      .from('sent_emails')
      .insert({
        order_id: orderId,
        queue_msg_id: -(Date.now() * 1000 + Math.floor(Math.random() * 1000)),
        provider_id: providerId,
        ...seed,
      })
      .select('id')
      .single()
    if (error) throw error
    return { id: data.id, providerId, orderId }
  }

  /** What the provider has reported of the sent mail so far. */
  async sentEmailDelivery(sentEmailId: string): Promise<SentEmailDelivery> {
    const { data, error } = await this.client
      .from('sent_emails')
      .select('delivered_at, bounced_at, bounce_reason, complained_at')
      .eq('id', sentEmailId)
      .single()
    if (error) throw error
    return data
  }

  /** The sent records of the order. */
  async sentEmails(orderId: string): Promise<SentEmailRow[]> {
    const { data, error } = await this.client
      .from('sent_emails')
      .select('id, provider_id, recipient, subject')
      .eq('order_id', orderId)
    if (error) throw error
    return data
  }

  /** The html bodies of the order's sent mails, as they went out. */
  async sentEmailBodies(orderId: string): Promise<string[]> {
    const { data, error } = await this.client.from('sent_emails').select('body_html').eq('order_id', orderId)
    if (error) throw error
    return data.map(row => row.body_html)
  }

  /** The order's mails the sender gave up on. */
  async failedEmails(orderId: string): Promise<FailedEmailRow[]> {
    const { data, error } = await this.client.from('failed_emails').select('id, reason').eq('order_id', orderId)
    if (error) throw error
    return data
  }

  /** The sent record of the message, or null while there is none; `order_id` is null for a mail about the system. */
  async sentEmailOf(msgId: number): Promise<EmailRecordOrder | null> {
    const { data, error } = await this.client.from('sent_emails').select('order_id').eq('queue_msg_id', msgId).maybeSingle()
    if (error) throw error
    return data
  }

  /** The failed record of the message, or null while there is none; `order_id` is null for a mail about the system. */
  async failedEmailOf(msgId: number): Promise<EmailRecordOrder | null> {
    const { data, error } = await this.client.from('failed_emails').select('order_id').eq('queue_msg_id', msgId).maybeSingle()
    if (error) throw error
    return data
  }

  /** Removes the message's sent or failed record — a record with no order, which no order's removal takes along. */
  async removeEmailRecords(msgId: number): Promise<void> {
    const { error: sentError } = await this.client.from('sent_emails').delete().eq('queue_msg_id', msgId)
    if (sentError) throw sentError
    const { error: failedError } = await this.client.from('failed_emails').delete().eq('queue_msg_id', msgId)
    if (failedError) throw failedError
  }

  /** The order's history entries of that event, with what each recorded. */
  async historyEntries(orderId: string, eventType: HistoryEvent): Promise<HistoryEntryRow[]> {
    const { data, error } = await this.client
      .from('history')
      .select('product_id, reason, meta')
      .eq('order_id', orderId)
      .eq('event_type', eventType)
    if (error) throw error
    return data
  }

  /** The order's history entries of that event, each with its user, its action and what it recorded. */
  async recordedEntries(orderId: string, eventType: HistoryEvent): Promise<RecordedEntryRow[]> {
    const { data, error } = await this.client
      .from('history')
      .select('user_id, action_id, meta')
      .eq('order_id', orderId)
      .eq('event_type', eventType)
    if (error) throw error
    return data
  }

  /**
   * The spec changes recorded for the order's products: one per PRODUCT_UPDATED
   * entry, each with the type's own fields before and after (the entry's
   * `meta.before.spec` and `meta.after.spec`).
   */
  async productSpecChanges(orderId: string): Promise<SpecChange[]> {
    const { data, error } = await this.client
      .from('history')
      .select('meta')
      .eq('order_id', orderId)
      .eq('event_type', 'PRODUCT_UPDATED')
    if (error) throw error
    const fields = (value: unknown): Record<string, unknown> =>
      value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
    return data.map(({ meta }) => ({
      before: fields(fields(fields(meta).before).spec),
      after: fields(fields(fields(meta).after).spec),
    }))
  }

  /** The action each of the order's history entries of that event belongs to. */
  async historyActionIds(orderId: string, eventType: HistoryEvent): Promise<(string | null)[]> {
    const { data, error } = await this.client
      .from('history')
      .select('action_id')
      .eq('order_id', orderId)
      .eq('event_type', eventType)
    if (error) throw error
    return data.map(entry => entry.action_id)
  }

  /** The ids of the order's history entries — of one event, or all of them. */
  async orderHistoryIds(orderId: string, eventType?: HistoryEvent): Promise<string[]> {
    let query = this.client.from('history').select('id').eq('order_id', orderId)
    if (eventType) query = query.eq('event_type', eventType)
    const { data, error } = await query
    if (error) throw error
    return data.map(entry => entry.id)
  }

  /** The ids of the entries about the customer itself (created, updated) — of one event, or all of them. Not its orders'. */
  async customerHistoryIds(customerId: string, eventType?: HistoryEvent): Promise<string[]> {
    let query = this.client.from('history').select('id').eq('customer_id', customerId)
    if (eventType) query = query.eq('event_type', eventType)
    const { data, error } = await query
    if (error) throw error
    return data.map(entry => entry.id)
  }

  /** How many history entries of that event the order has. */
  async historyCount(orderId: string, eventType: HistoryEvent): Promise<number> {
    const { count, error } = await this.client
      .from('history')
      .select('id', { count: 'exact', head: true })
      .eq('order_id', orderId)
      .eq('event_type', eventType)
    if (error) throw error
    return count ?? 0
  }

  /**
   * How many history entries are left about an order's record: those linked
   * to the order, to one of the products or to one of the files named.
   */
  async historyCountAbout(orderId: string, productIds: string[], fileIds: string[]): Promise<number> {
    const { count, error } = await this.client
      .from('history')
      .select('id', { count: 'exact', head: true })
      .or(`order_id.eq.${orderId},product_id.in.(${productIds.join(',')}),file_id.in.(${fileIds.join(',')})`)
    if (error) throw error
    return count ?? 0
  }

  /** The access token of one of the suite's logins — a user's session, as the app would present it. */
  async accessTokenOf(user: TestUser): Promise<string> {
    const client = await this.asUser(user)
    const { data, error } = await client.auth.getSession()
    if (error) throw error
    if (!data.session) throw new Error(`No session for ${user.email} after signing in`)
    return data.session.access_token
  }

  // ── Record protection ────────────────────────────────────────────────────
  //
  // What the guards of 20261103115958_gobd_record_protection leave standing:
  // rows read back by id after a refused or an allowed write.

  /** The order's header columns as stored. */
  async orderState(orderId: string): Promise<OrderState> {
    const { data, error } = await this.client
      .from('orders')
      .select('status, customer_id, payment_method, billing_note, is_archived')
      .eq('id', orderId)
      .single()
    if (error) throw error
    return data
  }

  /** The order's deadline as stored. */
  async orderDeadline(orderId: string): Promise<string | null> {
    const { data, error } = await this.client.from('orders').select('deadline').eq('id', orderId).single()
    if (error) throw error
    return data.deadline
  }

  /** How many orders the customer has. */
  async customerOrderCount(customerId: string): Promise<number> {
    const { count, error } = await this.client
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('customer_id', customerId)
    if (error) throw error
    return count ?? 0
  }

  /** The customer's name, email and phone as stored. */
  async customerContact(customerId: string): Promise<CustomerContact> {
    const { data, error } = await this.client.from('customers').select('name, email, phone').eq('id', customerId).single()
    if (error) throw error
    return data
  }

  /** Whether the order row is still there. */
  async orderExists(orderId: string): Promise<boolean> {
    const { count, error } = await this.client.from('orders').select('id', { count: 'exact', head: true }).eq('id', orderId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** Whether the product row is still there. */
  async productExists(productId: string): Promise<boolean> {
    const { count, error } = await this.client.from('products').select('id', { count: 'exact', head: true }).eq('id', productId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** How many products the order has, cancelled ones included. */
  async productCount(orderId: string): Promise<number> {
    const { count, error } = await this.client
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('order_id', orderId)
    if (error) throw error
    return count ?? 0
  }

  /** Whether the file row is still there. */
  async fileExists(fileId: string): Promise<boolean> {
    const { count, error } = await this.client.from('files').select('id', { count: 'exact', head: true }).eq('id', fileId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** Whether the customer row is still there. */
  async customerExists(customerId: string): Promise<boolean> {
    const { count, error } = await this.client.from('customers').select('id', { count: 'exact', head: true }).eq('id', customerId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** Whether the history entry is still there. */
  async historyEntryExists(historyId: string): Promise<boolean> {
    const { count, error } = await this.client.from('history').select('id', { count: 'exact', head: true }).eq('id', historyId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** The files attached to the order's products: one per `product_files` link, with the file row it points at. */
  async attachedFiles(orderId: string): Promise<AttachedFile[]> {
    const { data, error } = await this.client
      .from('product_files')
      .select('products!inner(order_id), files!inner(id, order_id, display_name, path)')
      .eq('products.order_id', orderId)
    if (error) throw error
    return data.map(({ files }) => ({
      id: files.id,
      orderId: files.order_id,
      displayName: files.display_name,
      path: files.path,
    }))
  }

  /** How many files the product links. */
  async productFileCount(productId: string): Promise<number> {
    const { count, error } = await this.client
      .from('product_files')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', productId)
    if (error) throw error
    return count ?? 0
  }

  /** How many time logs the product has. */
  async timeLogCount(productId: string): Promise<number> {
    const { count, error } = await this.client
      .from('product_time_logs')
      .select('id', { count: 'exact', head: true })
      .eq('product_id', productId)
    if (error) throw error
    return count ?? 0
  }

  /** Logs the minutes on the product for the login, written by them, as the time log form would. Returns the log's id. */
  async createTimeLog(productId: string, user: TestUser, minutes: number): Promise<string> {
    const userId = await this.userId(user)
    const { data, error } = await this.client
      .from('product_time_logs')
      .insert({ product_id: productId, user_id: userId, created_by: userId, minutes })
      .select('id')
      .single()
    if (error) throw error
    return data.id
  }

  /**
   * Writes one history entry of that event onto the order, with nothing else
   * recorded — linked to one of the order's products or files as well when
   * `record` names it, as the database links an entry about one. Returns the
   * entry's id. Removed with the order.
   */
  async createHistoryEntry(
    orderId: string,
    eventType: HistoryEvent,
    record: { productId?: string; fileId?: string } = {},
  ): Promise<string> {
    const { data, error } = await this.client
      .from('history')
      .insert({ order_id: orderId, event_type: eventType, product_id: record.productId ?? null, file_id: record.fileId ?? null })
      .select('id')
      .single()
    if (error) throw error
    return data.id
  }

  /**
   * Writes that many history entries of one event onto the order in a single
   * insert, so all of them share their `created_at` — as the entries of one
   * transaction do. Removed with the order.
   */
  async createHistoryEntries(orderId: string, eventType: HistoryEvent, count: number): Promise<void> {
    const rows = Array.from({ length: count }, () => ({ order_id: orderId, event_type: eventType }))
    const { error } = await this.client.from('history').insert(rows)
    if (error) throw error
  }

  // ── Record erasure ───────────────────────────────────────────────────────
  //
  // A record is due by the year of its last change, so a spec dates its
  // records back; the runner's connection is exempt from the guards that
  // keep a record's dates for the app. A row is dated before its entries:
  // changing it may write an entry of today, which the entries' update then
  // dates back too.

  /** Runs the record erasure the way the cron job runs it, and returns the run it recorded. */
  async eraseExpiredRecords(): Promise<RecordErasureRun> {
    const { data, error } = await this.client.rpc('fn_erase_expired_records')
    if (error) throw error
    return data
  }

  /**
   * Records a run of the erasure with those counts at that moment, as if the
   * erasure had run then under a 10-year period. Returns its id.
   */
  async createErasureRun(counts: ErasureRunCounts, ranAt: string): Promise<string> {
    const retentionYears = 10
    const { data, error } = await this.client
      .from('record_erasure_runs')
      .insert({
        ran_at: ranAt,
        retention_years: retentionYears,
        cutoff_year: new Date(ranAt).getFullYear() - retentionYears - 1,
        held_back_orders: 0,
        ...counts,
      })
      .select('id')
      .single()
    if (error) throw error
    return data.id
  }

  /** Deletes the recorded runs. */
  async removeErasureRuns(runIds: string[]): Promise<void> {
    if (runIds.length === 0) return
    const { error } = await this.client.from('record_erasure_runs').delete().in('id', runIds)
    if (error) throw error
  }

  /** Dates the order and every history entry about it back to that moment, so its last change lies there. */
  async backdateOrderRecord(orderId: string, at: string): Promise<void> {
    const { error: orderError } = await this.client.from('orders').update({ created_at: at }).eq('id', orderId)
    if (orderError) throw orderError
    const { error } = await this.client.from('history').update({ created_at: at }).eq('order_id', orderId)
    if (error) throw error
  }

  /** Dates the customer and their own history entries (those about no order) back to that moment. */
  async backdateCustomerRecord(customerId: string, at: string): Promise<void> {
    const { error: customerError } = await this.client.from('customers').update({ created_at: at }).eq('id', customerId)
    if (customerError) throw customerError
    const { error } = await this.client
      .from('history')
      .update({ created_at: at })
      .eq('customer_id', customerId)
      .is('order_id', null)
    if (error) throw error
  }

  /** Releases the product to production as the login would, through `release_to_production`; throws if refused. */
  async releaseToProductionAs(user: TestUser, productId: string): Promise<void> {
    const client = await this.asUser(user)
    const { error } = await client.rpc('release_to_production', { product_id: productId })
    if (error) throw error
  }

  /** Cancels the order as the login would from its header, through `cancel_order`; throws if refused. */
  async cancelOrderAs(user: TestUser, orderId: string): Promise<void> {
    const client = await this.asUser(user)
    const { error } = await client.rpc('cancel_order', { p_order_id: orderId })
    if (error) throw error
  }

  /** Books stock as the login would on a stock page, through `book_stock`; throws if refused. */
  async bookStockAs(user: TestUser, booking: Database['public']['Functions']['book_stock']['Args']): Promise<void> {
    const client = await this.asUser(user)
    const { error } = await client.rpc('book_stock', booking)
    if (error) throw error
  }

  /** Dates one history entry back to that moment. */
  async backdateHistoryEntry(historyId: string, at: string): Promise<void> {
    const { error } = await this.client.from('history').update({ created_at: at }).eq('id', historyId)
    if (error) throw error
  }

  /** Records a mail about no order (a backup alert) as sent at that moment. Returns its id. */
  async createOrderlessSentEmail(seed: SentEmailSeed, sentAt: string): Promise<string> {
    const { data, error } = await this.client
      .from('sent_emails')
      .insert({
        order_id: null,
        queue_msg_id: -(Date.now() * 1000 + Math.floor(Math.random() * 1000)),
        provider_id: crypto.randomUUID(),
        sent_at: sentAt,
        ...seed,
      })
      .select('id')
      .single()
    if (error) throw error
    return data.id
  }

  /** Deletes the sent mail's record, if it is there. */
  async removeSentEmail(sentEmailId: string): Promise<void> {
    const { error } = await this.client.from('sent_emails').delete().eq('id', sentEmailId)
    if (error) throw error
  }

  /** Whether the sent mail's record is still there. */
  async sentEmailExists(sentEmailId: string): Promise<boolean> {
    const { count, error } = await this.client.from('sent_emails').select('id', { count: 'exact', head: true }).eq('id', sentEmailId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  /** Whether the approval round is still there. */
  async approvalRequestExists(requestId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from('product_approval_requests')
      .select('id', { count: 'exact', head: true })
      .eq('id', requestId)
    if (error) throw error
    return (count ?? 0) > 0
  }

  // ── Business audit export ────────────────────────────────────────────────
  //
  // The document export_business_audit returns, asked for as the login would
  // from the export page; and what a spec needs around it.

  /** The export's document for the period and groups, asked for as the login; throws if refused. */
  async exportBusinessAuditAs(
    user: TestUser,
    period: AuditExportPeriod,
    groups: readonly AuditExportGroup[],
  ): Promise<AuditExportDocument> {
    const client = await this.asUser(user)
    const { data, error } = await client.rpc('export_business_audit', { p_from: period.from, p_to: period.to, p_groups: [...groups] })
    if (error) throw error
    return data as unknown as AuditExportDocument
  }

  /** Asks for the export's document as the login; the database's answer is returned, not thrown, since refusing is a case. */
  async tryExportBusinessAuditAs(
    user: TestUser,
    period: AuditExportPeriod,
    groups: readonly AuditExportGroup[],
  ): Promise<{ error: { code: string } | null }> {
    const client = await this.asUser(user)
    const { error } = await client.rpc('export_business_audit', { p_from: period.from, p_to: period.to, p_groups: [...groups] })
    return { error }
  }

  /**
   * The events `fn_audit_export_class` refuses to classify, out of those
   * named: it raises for an event it does not name, exported or not.
   */
  async unclassifiedHistoryEvents(events: readonly HistoryEvent[]): Promise<HistoryEvent[]> {
    const unclassified: HistoryEvent[] = []
    for (const event of events) {
      // An entry about no product with nothing recorded: the generated types
      // mark every argument required, so the two empty ones are cast.
      const { error } = await this.client.rpc('fn_audit_export_class', {
        p_event: event,
        p_product_id: null as unknown as string,
        p_meta: null as unknown as Json,
      })
      if (error) unclassified.push(event)
    }
    return unclassified
  }

  /** How many history entries the database holds, whatever they are about. */
  async historyTotal(): Promise<number> {
    const { count, error } = await this.client.from('history').select('id', { count: 'exact', head: true })
    if (error) throw error
    return count ?? 0
  }

  /** The ids of the product's history entries of that event. */
  async productHistoryIds(productId: string, eventType: HistoryEvent): Promise<string[]> {
    const { data, error } = await this.client
      .from('history')
      .select('id')
      .eq('product_id', productId)
      .eq('event_type', eventType)
    if (error) throw error
    return data.map(entry => entry.id)
  }

  /** Archives the order behind the app's back, as the header's archive action would. */
  async archiveOrder(orderId: string): Promise<void> {
    const { error } = await this.client.from('orders').update({ is_archived: true }).eq('id', orderId)
    if (error) throw error
  }
}
