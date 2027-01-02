/**
 * Photographs on the About page, served from public/images/about.
 *
 * `null` or an empty list means the picture has not been added yet, and the part
 * of the page that needs it is left out. To show one, put the file in that folder
 * and write its path here, e.g. founders: '/images/about/founders.jpg'.
 */
export const ABOUT_IMAGES: {
  founders: string | null
  tewodros: string
  tutoring: string | null
  studentSuccess: string[]
  bethel: string
  abreham: string
} = {
  founders: null,
  tewodros: '/images/about/emperor-tewodros-ii.jpg',
  tutoring: null,
  studentSuccess: [],
  bethel: '/images/about/bethel-berihun.jpg',
  abreham: '/images/about/abreham-bosha.jpg',
}
