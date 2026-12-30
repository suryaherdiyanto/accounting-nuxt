export interface SidenavMenuItem {
  // `title` and `label` are keys of the locale files
  title?: string
  label?: string
  icon?: string
  // Within the organization, '/coa' opens '/{id}/coa'
  to?: string
  children?: SidenavMenuItem[]
}

export const sidenavMenu: SidenavMenuItem[] = [
  { title: 'nav.accounting' },
  { label: 'nav.coa', icon: 'iconify lucide--chart-bar', to: '/coa' },
  { label: 'nav.journal', icon: 'iconify lucide--file-text', to: '#' },

  { title: 'nav.management' },
  { label: 'nav.products', icon: 'iconify lucide--package', to: '/products' },
  { label: 'nav.categories', icon: 'iconify lucide--tags', to: '/categories' },
  { label: 'nav.vendors', icon: 'iconify lucide--users', to: '/vendors' },
  { label: 'nav.customers', icon: 'iconify lucide--user', to: '/customers' },

  { title: 'nav.transactions' },
  { label: 'nav.invoices', icon: 'iconify lucide--scroll-text',
    children: [
      { label: 'nav.invoiceList', to: '#' },
      { label: 'nav.invoiceCreate', to: '#' }
    ]
   },
  { label: 'nav.expenses', icon: 'iconify lucide--banknote-arrow-down',
    children: [
      { label: 'nav.expenseList', to: '#' },
      { label: 'nav.expenseCreate', to: '#' }
    ]
   },

  { title: 'nav.reports'},
  { label: 'nav.balanceSheet', icon: 'iconify lucide--scale', to: '#' },
  { label: 'nav.profitLoss', icon: 'iconify lucide--file-chart-pie', to: '#' },
  { label: 'nav.cashFlow', icon: 'iconify lucide--file-chart-column', to: '#' },
]
