const notesRouter = require('express').Router()
const Note = require('../models/note')
const { userExtractor } = require('./../utils/middleware')

// GET toutes les notes
notesRouter.get('/', async (request, response) => {
    const notes = await Note.find({}).populate('user', { username: 1, name: 1 })
    response.json(notes)
})

// GET note par ID
notesRouter.get('/:id', async (request, response) => {
    const note = await Note.findById(request.params.id)
    if (note) {
        response.json(note)
    } else {
        response.status(404).end()
    }
})

// POST nouvelle note
notesRouter.post('/', userExtractor, async (request, response) => {
    const body = request.body

    const user = request.user

    const note = new Note({
        content: body.content,
        important: body.important || false,
        user: user._id,
    })

    const savedNote = await note.save()

    user.notes = user.notes.concat(savedNote._id)
    await user.save()

    response.status(201).json(savedNote)
})

// PUT mise à jour note
notesRouter.put('/:id', (request, response, next) => {
    const { content, important } = request.body
    Note.findById(request.params.id)
        .then((note) => {
            if (!note) {
                return response.status(410).json({
                    message: 'La note a déjà été supprimée du serveur.',
                })
            }
            note.content = content
            note.important = important
            return note.save().then((updatedNote) => response.json(updatedNote))
        })
        .catch((error) => next(error))
})

notesRouter.delete('/:id', userExtractor, async (request, response) => {
    const blog = await Note.findById(request.params.id)
    if (!blog) {
        return response.status(404).json({
            message: 'Le blog a déjà été supprimée du serveur.',
        })
    }

    const user = request.user

    if (blog.user.toString() !== user._id.toString()) {
        return response
            .status(403)
            .json({ error: 'only the creator can delete this blog' })
    }

    await Note.findByIdAndDelete(request.params.id)
    response.status(204).end()
})

module.exports = notesRouter
