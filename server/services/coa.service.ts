
import { ChartOfAccount } from "../database/schema";
import coaRepo from "../repositories/coa.repository";
import { PaginatedResults } from "../types/paginate";

const findById = async (id: number) => {
    return await coaRepo.findById(id)
}

const findByName = async (userId: number, name: string) => {
    return await coaRepo.findByName(userId, name)
}

const getByUserId = async (userId: number) => {
    return await coaRepo.getByUserId(userId)
}

const countByUserId = async (userId: number) => {
    return await coaRepo.countByUserId(userId)
}

const paginate = async (userId: number, page: number, perPage: number): Promise<PaginatedResults<ChartOfAccount>> => {
    const offset = (page - 1) * perPage
    const total = await coaRepo.countByUserId(userId)
    const chartOfAccounts = await coaRepo.getByUserId(userId, perPage, offset)

    return {
        total: total,
        perPage: perPage,
        items: chartOfAccounts
    }
}

export default {
    findById,
    findByName,
    getByUserId,
    countByUserId,
    paginate
}