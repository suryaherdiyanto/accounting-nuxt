<script setup lang="ts">
const { t } = useI18n()
const sidenavOpen = useState('sidenavOpen', () => false)
const colorMode = useState<'light' | 'dark'>('colorMode', () => 'light')

function toggleColorMode() {
    colorMode.value = colorMode.value === 'dark' ? 'light' : 'dark'
    try {
        localStorage.setItem('theme', colorMode.value)
    } catch {}
}

const notificationTabs = computed(() => [
    { id: 'all', label: t('notifications.tabs.all') },
    { id: 'mentions', label: t('notifications.tabs.mentions') },
    { id: 'followers', label: t('notifications.tabs.followers') },
    { id: 'invites', label: t('notifications.tabs.invites') }
])
const activeNotificationTab = ref('all')

const { user } = useUserSession()
const { organization } = useOrganization()
const logout = useLogout()

// Not awaited, the topbar doesn't have to wait for the list
const { data: organizations, status: organizationsStatus } = useFetch('/api/organizations', { lazy: true, server: false })

const organizationGroups = computed(() => [
    { label: t('topbar.owned'), items: organizations.value?.owned ?? [] },
    { label: t('topbar.joined'), items: organizations.value?.joined ?? [] },
].filter(group => group.items.length))

// Stays on the same section, e.g. '/app/{id}/coa'. Search and page belong to the previous organization
const route = useRoute()
const switchPath = (id: string) => `/app/${id}/${route.path.split('/')[3] || 'dashboard'}`

const { language, languages, setLanguage } = useLanguage()
</script>

<template>
    <div class="app-header min-h-topbar-height flex items-center sticky top-0 z-30 bg-(--topbar-background) border-b border-default-200">
        <div class="w-full flex items-center justify-between px-6">
            <div class="flex items-center gap-5">
                <button id="button-toggle-menu" type="button" class="btn btn-icon size-9 bg-default-400/10 hover:bg-default-150 rounded" :aria-label="$t('topbar.openMenu')" @click="sidenavOpen = !sidenavOpen">
                    <i class="iconify lucide--align-left text-xl"></i>
                </button>

                <!-- Organisasi -->
                <div class="topbar-item hs-dropdown [--placement:bottom-left] relative inline-flex">
                    <button type="button" class="hs-dropdown-toggle flex min-w-0 cursor-pointer items-center gap-2 font-semibold text-default-800 hover:text-primary" aria-haspopup="menu" aria-expanded="false" :aria-label="$t('topbar.switchOrganization')">
                        <i class="iconify lucide--building-2 size-4.5 shrink-0"></i>
                        <span class="max-w-28 truncate sm:max-w-48">{{ organization?.name }}</span>
                        <i class="iconify lucide--chevron-down size-4 shrink-0"></i>
                    </button>

                    <div class="hs-dropdown-menu w-64" role="menu">
                        <div class="max-h-72 overflow-y-auto">
                            <template v-for="group in organizationGroups" :key="group.label">
                                <p class="px-3 py-1.5 text-xs font-semibold text-default-500">{{ group.label }}</p>
                                <NuxtLink
                                    v-for="item in group.items"
                                    :key="item.id"
                                    :to="switchPath(item.id)"
                                    role="menuitem"
                                    :aria-current="item.id === organization?.id ? 'true' : undefined"
                                    class="flex items-center justify-between gap-3 rounded px-3 py-1.5 font-medium hover:bg-default-150"
                                    :class="item.id === organization?.id ? 'text-primary' : 'text-default-600'"
                                >
                                    <span class="truncate">{{ item.name }}</span>
                                    <i v-if="item.id === organization?.id" class="iconify lucide--check size-4 shrink-0"></i>
                                </NuxtLink>
                            </template>
                            <p v-if="!organizationGroups.length" class="px-3 py-1.5 text-default-500">
                                {{ organizationsStatus === 'error' ? $t('topbar.organizationsFailed') : $t('common.loading') }}
                            </p>
                        </div>

                        <div class="border-t border-default-200 -mx-2 my-2"></div>

                        <NuxtLink to="/organizations" role="menuitem" class="flex items-center gap-x-3.5 rounded px-3 py-1.5 font-medium text-default-600 hover:bg-default-150">
                            <i class="iconify lucide--settings-2 size-4"></i>
                            {{ $t('topbar.manageOrganizations') }}
                        </NuxtLink>
                    </div>
                </div>
            </div>

            <div class="flex items-center gap-3">
                <!-- Mode gelap / terang -->
                <div class="topbar-item">
                    <button type="button" class="btn btn-icon size-8 hover:bg-default-150 transition-[scale] rounded-full" :aria-label="$t('topbar.toggleTheme')" @click="toggleColorMode">
                        <i class="iconify tabler--moon text-xl absolute dark:scale-0 dark:-rotate-90 scale-100 rotate-0 transition-all duration-200"></i>
                        <i class="iconify tabler--sun text-xl absolute dark:scale-100 dark:rotate-0 scale-0 rotate-90 transition-all duration-200"></i>
                    </button>
                </div>

                <!-- Notifikasi -->
                <div class="topbar-item hs-dropdown [--auto-close:inside] relative inline-flex">
                    <button type="button" class="hs-dropdown-toggle btn btn-icon size-8 hover:bg-default-150 rounded-full relative" aria-haspopup="menu" aria-expanded="false" :aria-label="$t('notifications.title')">
                        <i class="iconify lucide--bell-ring size-4.5"></i>
                        <span class="absolute end-0 top-0 size-1.5 bg-primary/90 rounded-full"></span>
                    </button>

                    <div class="hs-dropdown-menu max-w-100 p-0" role="menu">
                        <div class="p-4 border-b border-default-200">
                            <div class="flex items-center gap-2">
                                <h3 class="text-base text-default-800">{{ $t('notifications.title') }}</h3>
                                <span class="size-5 font-semibold bg-orange-500 rounded text-white flex items-center justify-center text-xs">3</span>
                            </div>
                        </div>

                        <nav class="flex gap-x-1 bg-default-150 p-2 border-b border-default-200" role="tablist">
                            <button
                                v-for="tab in notificationTabs"
                                :key="tab.id"
                                type="button"
                                role="tab"
                                class="py-0.5 px-4 rounded font-semibold inline-flex items-center gap-x-2 text-xs whitespace-nowrap"
                                :class="activeNotificationTab === tab.id ? 'bg-card text-primary' : 'text-default-500'"
                                :aria-selected="activeNotificationTab === tab.id"
                                @click="activeNotificationTab = tab.id"
                            >
                                {{ tab.label }}
                            </button>
                        </nav>

                        <div class="h-80 overflow-y-auto">
                            <a v-for="n in 3" :key="n" href="#" class="flex gap-3 p-4 items-start hover:bg-default-150">
                                <div class="size-10 rounded-md bg-primary/10 flex justify-center items-center shrink-0">
                                    <i class="iconify lucide--bell size-5 text-primary"></i>
                                </div>
                                <div class="flex justify-between gap-2 w-full text-sm">
                                    <div>
                                        <h6 class="mb-1 font-medium text-default-800">{{ $t('notifications.sample', { n }) }}</h6>
                                        <p class="flex items-center gap-1 text-default-500 text-xs">
                                            <i class="iconify lucide--clock align-middle size-3.5"></i>
                                            <span>{{ $t('notifications.today', { time: `09:${10 * n}` }) }}</span>
                                        </p>
                                    </div>
                                    <div class="flex items-start gap-2 text-xs text-default-500">
                                        <div class="size-1.5 mt-1 bg-primary rounded-full"></div>{{ $t('notifications.minutes', { n }) }}
                                    </div>
                                </div>
                            </a>
                        </div>

                        <div class="flex items-center justify-between p-4 border-t border-default-200">
                            <a href="#" class="text-sm font-medium text-default-900">{{ $t('notifications.manage') }}</a>
                            <button type="button" class="btn btn-sm text-white bg-primary">
                                {{ $t('notifications.viewAll') }}
                                <i class="iconify lucide--move-right size-4"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Pengaturan -->
                <div class="topbar-item hs-dropdown [--placement:bottom-right] relative inline-flex">
                    <button class="hs-dropdown-toggle btn btn-icon size-8 hover:bg-default-150 rounded-full" type="button" aria-haspopup="menu" aria-expanded="false" :aria-label="$t('topbar.settings')">
                        <i class="iconify lucide--settings size-4.5"></i>
                    </button>

                    <div class="hs-dropdown-menu min-w-48" role="menu">
                        <!-- Preline looks for the radio items of the same `.group` -->
                        <div class="group" role="group" aria-labelledby="language-label">
                            <p id="language-label" class="px-3 py-1.5 text-xs font-semibold text-default-500">{{ $t('topbar.language') }}</p>
                            <button
                                v-for="item in languages"
                                :key="item.code"
                                type="button"
                                role="menuitemradio"
                                :lang="item.code"
                                :aria-checked="item.code === language"
                                class="flex w-full items-center justify-between gap-3 rounded px-3 py-1.5 font-medium hover:bg-default-150"
                                :class="item.code === language ? 'text-primary' : 'text-default-600'"
                                @click="setLanguage(item.code)"
                            >
                                {{ item.name }}
                                <i v-if="item.code === language" class="iconify lucide--check size-4 shrink-0"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Profil -->
                <div class="topbar-item hs-dropdown relative inline-flex">
                    <button class="hs-dropdown-toggle cursor-pointer size-9.5 rounded-full bg-primary/10 text-primary flex items-center justify-center" type="button" aria-haspopup="menu" aria-expanded="false" :aria-label="$t('topbar.profile')">
                        <i class="iconify lucide--user size-5"></i>
                    </button>

                    <div class="hs-dropdown-menu min-w-48" role="menu">
                        <div class="p-2">
                            <h6 class="mb-2 text-default-500">{{ $t('topbar.welcome') }}</h6>
                            <div class="flex gap-3">
                                <div class="relative inline-block">
                                    <div v-if="organization?.logo" class="size-12 rounded bg-primary/10 text-primary flex items-center justify-center">
                                        <img :src="organization?.logo" :alt="$t('topbar.logo')" class="w-full h-full object-cover rounded" />
                                    </div>
                                    <div v-else class="size-12 rounded bg-primary/10 text-primary flex items-center justify-center">
                                        <i class="iconify lucide--user size-6"></i>
                                    </div>
                                    <span class="-top-1 -end-1 absolute size-2.5 bg-green-400 border-2 border-white rounded-full"></span>
                                </div>
                                <div class="flex flex-col justify-center">
                                    <h6 class="mb-1 text-sm font-semibold text-default-800">{{ organization?.name }}</h6>
                                </div>
                            </div>
                        </div>

                        <div class="border-t border-t-default-200 -mx-2 my-2"></div>

                        <div class="flex flex-col gap-y-1">
                            <a class="flex items-center gap-x-3.5 py-1.5 font-medium px-3 text-default-600 hover:bg-default-150 rounded" href="#">
                                <i class="iconify lucide--mail size-4"></i>
                                {{ $t('topbar.inbox') }}
                                <span class="size-4.5 font-semibold bg-danger rounded text-white flex items-center justify-center text-xs">15</span>
                            </a>
                            <a class="flex items-center gap-x-3.5 py-1.5 font-medium px-3 text-default-600 hover:bg-default-150 rounded" href="#">
                                <i class="iconify lucide--messages-square size-4"></i>
                                {{ $t('topbar.chat') }}
                            </a>
                            <a class="flex items-center gap-x-3.5 py-1.5 font-medium px-3 text-default-600 hover:bg-default-150 rounded" href="#">
                                <i class="iconify lucide--gem size-4"></i>
                                {{ $t('topbar.upgrade') }}
                            </a>

                            <NuxtLink to="/organizations" class="flex items-center gap-x-3.5 py-1.5 font-medium px-3 text-default-600 hover:bg-default-150 rounded">
                                <i class="iconify lucide--building-2 size-4"></i>
                                {{ $t('topbar.changeOrganization') }}
                            </NuxtLink>

                            <div class="border-t border-default-200 -mx-2 my-1"></div>

                            <button type="button" class="flex items-center gap-x-3.5 py-1.5 font-medium px-3 text-default-600 hover:bg-default-150 rounded w-full" @click="logout">
                                <i class="iconify lucide--log-out size-4"></i>
                                {{ $t('common.logout') }}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>
