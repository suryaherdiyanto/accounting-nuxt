<script setup lang="ts">
const { user } = useUserSession()
const logout = useLogout()
</script>

<template>
    <div class="min-h-screen bg-body-bg text-body-color">
        <header class="flex min-h-topbar-height items-center justify-between gap-4 border-b border-default-200 bg-card px-6">
            <NuxtLink to="/organizations" class="font-tourney text-2xl font-bold text-primary">Kaskara</NuxtLink>

            <div class="flex min-w-0 items-center gap-3">
                <span class="truncate text-sm text-default-500">{{ user?.email }}</span>
                <AppButton size="sm" soft variant="secondary" @click="logout">
                    <i class="iconify lucide--log-out size-4"></i>
                    {{ $t('common.logout') }}
                </AppButton>
            </div>
        </header>

        <main class="mx-auto w-full max-w-5xl p-6">
            <slot />
        </main>
    </div>
</template>
