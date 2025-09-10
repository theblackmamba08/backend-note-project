const notesRouter = require('express').Router()
const Note = require('../models/note')
const User = require('../models/user')
const jwt = require('jsonwebtoken')

// fonction utilitaire pour extraire le token depuis l'en-tête Authorization
const getTokenFrom = (request) => {
    const authorization = request.get('authorization')
    if (authorization && authorization.startsWith('Bearer ')) {
        return authorization.replace('Bearer ', '')
    }
    return null
}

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
notesRouter.post('/', async (request, response) => {
    const body = request.body

    const decodedToken = jwt.verify(getTokenFrom(request), process.env.SECRET)
    if (!decodedToken.id) {
        return response.status(401).json({ error: 'token invalid' })
    }

    const user = await User.findById(decodedToken.id)
    if (!user) {
        return response
            .status(400)
            .json({ error: 'userId missing or not valid' })
    }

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

// DELETE note
// notesRouter.delete('/:id', (request, response, next) => {
//     Note.findById(request.params.id)
//         .then(note => {
//             if (!note) {
//                 return response.status(410).json({
//                     message: 'La note a déjà été supprimée du serveur.'
//                 })
//             }
//             return Note.findByIdAndDelete(request.params.id)
//                 .then(() => response.status(204).end())
//         })
//         .catch(error => next(error))
// })

notesRouter.delete('/:id', async (request, response) => {
    await Note.findByIdAndDelete(request.params.id)
    response.status(204).end()
})

module.exports = notesRouter
