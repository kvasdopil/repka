"""A mesh of Blender's with one layout of its picture becomes a part of a model of the game."""
import numpy as np


class Part:
    pass


def carry(mesh, place, turn):
    """`place` puts points into the axes of the game, `turn` directions. The mesh hangs on nothing: its one bone is the first."""
    mesh.calc_loop_triangles()
    loops = np.empty(len(mesh.loop_triangles) * 3, int)
    mesh.loop_triangles.foreach_get("loops", loops)
    co, vi, uv, no = np.empty(len(mesh.vertices) * 3), np.empty(len(mesh.loops), int), np.empty(len(mesh.loops) * 2), np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", co)
    mesh.vertices.foreach_get("normal", no)
    mesh.loops.foreach_get("vertex_index", vi)
    mesh.uv_layers[0].data.foreach_get("uv", uv)
    co, no, uv = place(co.reshape(-1, 3)), turn(no.reshape(-1, 3)), uv.reshape(-1, 2)
    key = np.concatenate([vi[loops][:, None], np.round(uv[loops] * 65535).astype(int)], 1)
    _, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
    own = vi[loops][first]
    n = len(own)
    s = Part()
    s.P, s.N, s.uv, s.I = co[own], no[own], uv[loops][first], back.ravel().reshape(-1, 3)
    s.col, s.ao, s.aux, s.vm = np.ones((n, 3)), np.ones(n), np.zeros((n, 3)), np.zeros(n)
    s.ix, s.wt = np.zeros((n, 4), int), np.tile([1.0, 0, 0, 0], (n, 1))
    return s
