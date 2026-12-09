import { base_url } from '../../../../compugrade-constants'
import { getLocalCivilDateString } from '../../../utils/dates'
import { downloadBlobResponse } from '../../reports/services/reportsApi'
import { getCourseIdSet } from '../utils/courseOverlap'
import { fetchStudentsList } from './classroomApi'

const EXPORT_PATH = '/api/grading/export_class_data'

function sanitizeFilenamePart(value, fallback = 'class') {
  const cleaned = String(value || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || fallback
}

/**
 * Build download name: class name + school name + local export date.
 * @param {{ className?: string, schoolName?: string, exportDate?: string }} params
 */
export function buildExportClassDataFilename({
  className,
  schoolName,
  exportDate = getLocalCivilDateString(),
} = {}) {
  const parts = [
    sanitizeFilenamePart(className, 'class'),
    sanitizeFilenamePart(schoolName, 'school'),
    sanitizeFilenamePart(exportDate, getLocalCivilDateString()),
  ]
  return `${parts.join('_')}.xlsx`
}

/**
 * Map LMS roster rows to the export_class_data students payload.
 * Backend uses this list as-is for the Students sheet.
 */
export function mapStudentsForClassDataExport(students) {
  return (Array.isArray(students) ? students : [])
    .map((student) => {
      const userId = student?.user_id ?? student?.id
      if (userId == null || userId === '') return null
      return {
        user_id: Number(userId),
        username: student?.username || '',
        first_name: student?.first_name || student?.firstName || '',
        last_name: student?.last_name || student?.lastName || '',
        email: student?.email || '',
      }
    })
    .filter(Boolean)
}

export function buildExportClassDataBody({ courseIds, students }) {
  return {
    course_ids: (Array.isArray(courseIds) ? courseIds : []).map(String).filter(Boolean),
    students: mapStudentsForClassDataExport(students),
  }
}

async function readExportError(response) {
  const text = (await response.text().catch(() => '')) || ''
  if (response.status === 401) {
    return 'Your session has expired. Please sign in again.'
  }
  if (response.status === 400) {
    return text || 'Export requires at least one course and one student.'
  }
  return text || 'Failed to export class data.'
}

/**
 * POST /api/grading/export_class_data → spreadsheet blob response.
 */
export async function postExportClassData({ courseIds, students }) {
  const body = buildExportClassDataBody({ courseIds, students })
  if (!body.course_ids.length || !body.students.length) {
    const error = new Error('Export requires at least one course and one student.')
    error.status = 400
    throw error
  }

  const response = await fetch(`${base_url}${EXPORT_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const error = new Error(await readExportError(response))
    error.status = response.status
    throw error
  }

  return response
}

/**
 * Fetch roster for the class, call export API, trigger browser download.
 */
export async function exportClassDataForClassroom(classroom, { schoolName } = {}) {
  if (!classroom?.id) {
    throw new Error('Class not found.')
  }

  const courseIds = [...getCourseIdSet(classroom)]
  if (!courseIds.length) {
    throw new Error('This class has no assigned courses to export.')
  }

  const roster = await fetchStudentsList(classroom.id)
  const students = Array.isArray(roster?.students) ? roster.students : []
  if (!students.length) {
    throw new Error('This class has no students to export.')
  }

  const response = await postExportClassData({ courseIds, students })
  const fallbackFilename = buildExportClassDataFilename({
    className: classroom.name,
    schoolName,
  })
  await downloadBlobResponse(response, fallbackFilename)
  return fallbackFilename
}
