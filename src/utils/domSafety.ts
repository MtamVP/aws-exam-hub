export interface DomLikeNode {
  parentNode: DomLikeNode | null;
  nodeName?: string;
  firstChild?: DomLikeNode | null;
  removeChild(child: DomLikeNode): DomLikeNode;
  insertBefore(newNode: DomLikeNode, referenceNode: DomLikeNode | null): DomLikeNode;
}

export interface PatchableNodePrototype {
  removeChild: (child: never) => unknown;
  insertBefore: (node: never, child: never) => unknown;
}

const patchedProtos = new WeakSet<object>();

/**
 * Prevents React 19 reconciliation crashes ("NotFoundError: removeChild / insertBefore")
 * when Chrome Google Translate or browser extensions wrap Text nodes inside <font> tags
 * and detach them from React's expected parent Element.
 */
export function installDomSafetyPatch(targetProto?: object): void {
  const proto =
    targetProto ??
    (typeof Node === 'function' && Node.prototype ? (Node.prototype as object) : null);

  if (!proto || patchedProtos.has(proto)) return;
  patchedProtos.add(proto);

  const nodeProto = proto as {
    removeChild: (child: DomLikeNode) => DomLikeNode;
    insertBefore: (newNode: DomLikeNode, referenceNode: DomLikeNode | null) => DomLikeNode;
  };

  const originalRemoveChild = nodeProto.removeChild;
  const originalInsertBefore = nodeProto.insertBefore;

  if (typeof originalRemoveChild !== 'function' || typeof originalInsertBefore !== 'function') {
    return;
  }

  nodeProto.removeChild = function <T extends DomLikeNode>(this: DomLikeNode, child: T): T {
    if (!child || child.parentNode === this) {
      return originalRemoveChild.call(this, child) as T;
    }

    // Node was reparented externally (e.g. wrapped inside <font> by browser translator)
    try {
      if (child.parentNode) {
        let wrapper: DomLikeNode | null = child.parentNode;
        originalRemoveChild.call(wrapper, child);

        // Clean up empty <font> translator wrappers up toward `this`
        while (
          wrapper &&
          wrapper !== this &&
          wrapper.parentNode &&
          wrapper.nodeName?.toUpperCase() === 'FONT' &&
          !wrapper.firstChild
        ) {
          const nextParent: DomLikeNode | null = wrapper.parentNode;
          originalRemoveChild.call(nextParent, wrapper);
          wrapper = nextParent;
        }
      }
    } catch {
      // Ignore third-party DOM mutation mismatches to prevent crashing React
    }

    return child;
  };

  nodeProto.insertBefore = function <T extends DomLikeNode>(
    this: DomLikeNode,
    newNode: T,
    referenceNode: DomLikeNode | null,
  ): T {
    if (!referenceNode || referenceNode.parentNode === this) {
      return originalInsertBefore.call(this, newNode, referenceNode) as T;
    }

    // If referenceNode was wrapped inside a <font> child of `this`, insert before that wrapper
    try {
      let ancestor: DomLikeNode | null = referenceNode.parentNode;
      while (ancestor && ancestor !== this) {
        if (ancestor.parentNode === this) {
          return originalInsertBefore.call(this, newNode, ancestor) as T;
        }
        ancestor = ancestor.parentNode;
      }
    } catch {
      // Ignore third-party DOM mutation mismatches to prevent crashing React
    }

    return newNode;
  };
}
